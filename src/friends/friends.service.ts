import { Injectable, BadRequestException, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Friendship, FriendshipStatus } from './entities/friendship.entity';
import { User } from '../users/user.entity';
@Injectable()
export class FriendsService {
  constructor(
    @InjectRepository(Friendship)
    private readonly friendshipRepo: Repository<Friendship>,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>
  ) {}
  async sendRequest(requesterId: string, addresseeUsername: string): Promise<Friendship> {
    const addressee = await this.userRepo.findOne({
      where: { username: addresseeUsername },
    });
    if (!addressee) {
      throw new NotFoundException(`"${addresseeUsername}" kullanıcı adına sahip kullanıcı bulunamadı`);
    }
    if (addressee.id === requesterId) {
      throw new BadRequestException('Kendine arkadaşlık isteği gönderemezsin');
    }
    const existing = await this.friendshipRepo
      .createQueryBuilder('f')
      .where('(f.requesterId = :rid AND f.addresseeId = :aid) OR (f.requesterId = :aid AND f.addresseeId = :rid)', {
        rid: requesterId,
        aid: addressee.id,
      })
      .getOne();
    if (existing) {
      if (existing.status === FriendshipStatus.ACCEPTED) {
        throw new ConflictException('Zaten arkadaşsınız');
      }
      if (existing.status === FriendshipStatus.PENDING) {
        throw new ConflictException('Zaten bekleyen bir istek var');
      }
      if (existing.status === FriendshipStatus.BLOCKED) {
        throw new BadRequestException('Bu kullanıcıyla iletişim kurulamıyor');
      }
      existing.status = FriendshipStatus.PENDING;
      existing.requesterId = requesterId;
      existing.addresseeId = addressee.id;
      return this.friendshipRepo.save(existing);
    }
    const friendship = this.friendshipRepo.create({
      requesterId,
      addresseeId: addressee.id,
      status: FriendshipStatus.PENDING,
    });
    return this.friendshipRepo.save(friendship);
  }
  async acceptRequest(friendshipId: string, userId: string): Promise<Friendship> {
    const friendship = await this.friendshipRepo.findOne({
      where: { id: friendshipId },
    });
    if (!friendship) throw new NotFoundException('İstek bulunamadı');
    if (friendship.addresseeId !== userId) {
      throw new BadRequestException('Bu isteği sadece alıcı kabul edebilir');
    }
    if (friendship.status !== FriendshipStatus.PENDING) {
      throw new BadRequestException('Bu istek zaten işlenmiş');
    }
    friendship.status = FriendshipStatus.ACCEPTED;
    return this.friendshipRepo.save(friendship);
  }
  async rejectRequest(friendshipId: string, userId: string): Promise<Friendship> {
    const friendship = await this.friendshipRepo.findOne({
      where: { id: friendshipId },
    });
    if (!friendship) throw new NotFoundException('İstek bulunamadı');
    if (friendship.addresseeId !== userId) {
      throw new BadRequestException('Bu isteği sadece alıcı reddedebilir');
    }
    if (friendship.status !== FriendshipStatus.PENDING) {
      throw new BadRequestException('Bu istek zaten işlenmiş');
    }
    friendship.status = FriendshipStatus.REJECTED;
    return this.friendshipRepo.save(friendship);
  }
  async removeFriend(friendshipId: string, userId: string): Promise<void> {
    const friendship = await this.friendshipRepo.findOne({
      where: { id: friendshipId },
    });
    if (!friendship) throw new NotFoundException('Arkadaşlık bulunamadı');
    if (friendship.requesterId !== userId && friendship.addresseeId !== userId) {
      throw new BadRequestException('Bu arkadaşlığa erişiminiz yok');
    }
    await this.friendshipRepo.remove(friendship);
  }
  async getPendingRequests(userId: string): Promise<Friendship[]> {
    return this.friendshipRepo.find({
      where: {
        addresseeId: userId,
        status: FriendshipStatus.PENDING,
      },
      relations: ['requester'],
      order: { createdAt: 'DESC' },
    });
  }
  async getSentRequests(userId: string): Promise<Friendship[]> {
    return this.friendshipRepo.find({
      where: {
        requesterId: userId,
        status: FriendshipStatus.PENDING,
      },
      relations: ['addressee'],
      order: { createdAt: 'DESC' },
    });
  }
  async getFriends(userId: string): Promise<any[]> {
    const friendships = await this.friendshipRepo
      .createQueryBuilder('f')
      .leftJoinAndSelect('f.requester', 'requester')
      .leftJoinAndSelect('f.addressee', 'addressee')
      .where('(f.requesterId = :uid OR f.addresseeId = :uid) AND f.status = :status', {
        uid: userId,
        status: FriendshipStatus.ACCEPTED,
      })
      .orderBy('f.updatedAt', 'DESC')
      .getMany();
    return friendships.map(f => {
      const friend = f.requesterId === userId ? f.addressee : f.requester;
      return {
        friendshipId: f.id,
        id: friend.id,
        username: friend.username,
        level: friend.level,
        since: f.updatedAt,
      };
    });
  }
  async searchByUsername(query: string, currentUserId: string): Promise<any[]> {
    if (!query || query.length < 2) return [];
    const users = await this.userRepo
      .createQueryBuilder('u')
      .where('u.username ILIKE :query', { query: `%${query}%` })
      .andWhere('u.id != :uid', { uid: currentUserId })
      .select(['u.id', 'u.username', 'u.level'])
      .limit(10)
      .getMany();
    return users.map(u => ({
      id: u.id,
      username: u.username,
      level: u.level,
    }));
  }
}
