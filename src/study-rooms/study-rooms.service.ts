import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ForbiddenException,
  Logger,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { StudyRoom, RoomCategory, VideoState } from './entities/study-room.entity';
import { RoomMember, MemberRole } from './entities/room-member.entity';
import { RoomMessage, MessageType } from './entities/room-message.entity';
import { CreateRoomDto } from './dto/create-room.dto';
@Injectable()
export class StudyRoomsService {
  private readonly logger = new Logger(StudyRoomsService.name);
  constructor(
    @InjectRepository(StudyRoom)
    private readonly roomRepo: Repository<StudyRoom>,
    @InjectRepository(RoomMember)
    private readonly memberRepo: Repository<RoomMember>,
    @InjectRepository(RoomMessage)
    private readonly messageRepo: Repository<RoomMessage>,
  ) {}
  async createRoom(dto: CreateRoomDto, userId: string): Promise<StudyRoom> {
    const room = this.roomRepo.create({
      name: dto.name,
      topic: dto.topic,
      category: dto.category || RoomCategory.SERBEST,
      createdById: userId,
    });
    const savedRoom = await this.roomRepo.save(room);
    const member = this.memberRepo.create({
      roomId: savedRoom.id,
      userId,
      role: MemberRole.OWNER,
      isOnline: true,
    });
    await this.memberRepo.save(member);
    return this.getRoomById(savedRoom.id);
  }
  async listRooms(category?: string, topic?: string): Promise<any[]> {
    const qb = this.roomRepo
      .createQueryBuilder('room')
      .leftJoin('room.members', 'member')
      .addSelect('COUNT(member.id)', 'memberCount')
      .where('room.isActive = :active', { active: true })
      .andWhere('room.createdAt > :cutoff', { cutoff: new Date(Date.now() - 24 * 60 * 60 * 1000) })
      .groupBy('room.id')
      .orderBy('room.createdAt', 'DESC');
    if (category) {
      qb.andWhere('room.category = :category', { category });
    }
    if (topic) {
      qb.andWhere('room.topic ILIKE :topic', { topic: `%${topic}%` });
    }
    const rooms = await qb.getRawAndEntities();
    return rooms.entities.map((room, i) => ({
      id: room.id,
      name: room.name,
      topic: room.topic,
      category: room.category,
      maxMembers: room.maxMembers,
      memberCount: parseInt(rooms.raw[i].memberCount, 10) || 0,
      currentVideoTitle: room.currentVideoTitle,
      videoState: room.videoState,
      createdAt: room.createdAt,
    }));
  }
  async getRoomById(roomId: string): Promise<StudyRoom> {
    const room = await this.roomRepo.findOne({
      where: { id: roomId },
      relations: ['members', 'members.user', 'createdBy'],
    });
    if (!room) throw new NotFoundException('Oda bulunamadı');
    return room;
  }
  async joinRoom(roomId: string, userId: string): Promise<{ room: StudyRoom; member: RoomMember }> {
    const room = await this.getRoomById(roomId);
    if (!room.isActive) {
      throw new BadRequestException('Bu oda artık aktif değil');
    }
    const existingMember = await this.memberRepo.findOne({
      where: { roomId, userId },
    });
    if (existingMember) {
      existingMember.isOnline = true;
      await this.memberRepo.save(existingMember);
      return { room, member: existingMember };
    }
    const memberCount = await this.memberRepo.count({ where: { roomId } });
    if (memberCount >= room.maxMembers) {
      throw new BadRequestException('Oda dolu (max ' + room.maxMembers + ' kişi)');
    }
    const member = this.memberRepo.create({
      roomId,
      userId,
      role: MemberRole.MEMBER,
      isOnline: true,
    });
    const savedMember = await this.memberRepo.save(member);
    return { room, member: savedMember };
  }
  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const member = await this.memberRepo.findOne({
      where: { roomId, userId },
    });
    if (!member) return;
    await this.memberRepo.remove(member);
    const remaining = await this.memberRepo.count({ where: { roomId } });
    if (remaining === 0) {
      // Odalar artık hemen kapanmıyor, 24 saat sonra otomatik pasif sayılacak veya sahibi silebilir
      this.logger.log(`Room ${roomId} is now empty but remains active`);
    }
  }
  async setMemberOffline(roomId: string, userId: string): Promise<void> {
    await this.memberRepo.update(
      { roomId, userId },
      { isOnline: false },
    );
  }
  async deleteRoom(roomId: string, userId: string): Promise<void> {
    const room = await this.getRoomById(roomId);
    if (room.createdById !== userId) {
      throw new ForbiddenException('Sadece oda sahibi odayı silebilir');
    }
    await this.roomRepo.remove(room);
  }
  async saveMessage(
    roomId: string,
    senderId: string,
    content: string,
    type: MessageType = MessageType.TEXT,
  ): Promise<RoomMessage> {
    const message = this.messageRepo.create({
      roomId,
      senderId,
      content,
      type,
    });
    return this.messageRepo.save(message);
  }
  async getMessages(roomId: string, limit: number = 50): Promise<RoomMessage[]> {
    return this.messageRepo.find({
      where: { roomId },
      relations: ['sender'],
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }
  async changeVideo(
    roomId: string,
    userId: string,
    videoUrl: string,
    videoTitle?: string,
  ): Promise<StudyRoom> {
    const room = await this.getRoomById(roomId);
    const member = await this.memberRepo.findOne({
      where: { roomId, userId },
    });
    if (!member) throw new ForbiddenException('Odanın üyesi değilsiniz');
    room.currentVideoUrl = videoUrl;
    room.currentVideoTitle = videoTitle || 'Video';
    room.videoState = VideoState.PLAYING;
    room.videoTimestamp = 0;
    room.videoUpdatedAt = new Date();
    return this.roomRepo.save(room);
  }
  async syncVideo(
    roomId: string,
    state: VideoState,
    timestamp: number,
  ): Promise<void> {
    await this.roomRepo.update(roomId, {
      videoState: state,
      videoTimestamp: timestamp,
      videoUpdatedAt: new Date(),
    });
  }
  async getCurrentVideoState(roomId: string): Promise<{
    videoUrl?: string;
    videoTitle?: string;
    state: VideoState;
    timestamp: number;
  }> {
    const room = await this.roomRepo.findOne({ where: { id: roomId } });
    if (!room) throw new NotFoundException('Oda bulunamadı');
    let currentTimestamp = room.videoTimestamp;
    if (room.videoState === VideoState.PLAYING && room.videoUpdatedAt) {
      const elapsed = (Date.now() - new Date(room.videoUpdatedAt).getTime()) / 1000;
      currentTimestamp += elapsed;
    }
    return {
      videoUrl: room.currentVideoUrl,
      videoTitle: room.currentVideoTitle,
      state: room.videoState,
      timestamp: currentTimestamp,
    };
  }
  async getOnlineMemberCount(roomId: string): Promise<number> {
    return this.memberRepo.count({ where: { roomId, isOnline: true } });
  }
  async getRoomMembers(roomId: string): Promise<any[]> {
    const members = await this.memberRepo.find({
      where: { roomId },
      relations: ['user'],
      order: { joinedAt: 'ASC' },
    });
    return members.map((m) => ({
      userId: m.userId,
      nickname: m.user.nickname || m.user.username,
      role: m.role,
      isOnline: m.isOnline,
      joinedAt: m.joinedAt,
    }));
  }
}