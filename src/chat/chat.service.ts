import { Injectable, Optional } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GeminiService } from './gemini.service';
import { ProfileService } from '../profile/profile.service';
import { DirectMessage } from './entities/direct-message.entity';
import { User } from '../users/user.entity';
@Injectable()
export class ChatService {
  constructor(
    @InjectRepository(DirectMessage)
    private readonly dmRepository: Repository<DirectMessage>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly geminiService: GeminiService,
    @Optional() private readonly profileService: ProfileService
  ) {}
  async canJoinRoom(userId: string, roomId: string): Promise<boolean> {
    if (roomId.startsWith('ai_')) {
      return true;
    }
    if (roomId.startsWith('dm_')) {
      const parts = roomId.split('_');
      return parts.length === 3 && (parts[1] === userId || parts[2] === userId);
    }
    return true;
  }
  async getChatResponse(prompt: string, userId?: string): Promise<{ reply: string; model: string }> {
    let profileContext = '';
    if (userId && this.profileService) {
      profileContext = await this.profileService.getChatContext(userId);
    }
    const enrichedPrompt = profileContext ? `${profileContext}\n\nKullanıcı mesajı: ${prompt}` : prompt;
    const response = await this.geminiService.generateResponse(enrichedPrompt);
    return {
      reply: response.text,
      model: response.model,
    };
  }

  async sendDirectMessage(senderId: string, receiverId: string, content: string) {
    const sender = await this.userRepository.findOne({ where: { id: senderId } });
    const receiver = await this.userRepository.findOne({ where: { id: receiverId } });
    if (!sender) throw new Error('Gönderici bulunamadı');
    if (!receiver) throw new Error('Alıcı bulunamadı');

    const dm = this.dmRepository.create({
      sender,
      receiver,
      content,
    });
    const saved = await this.dmRepository.save(dm);
    // Return with relations loaded
    saved.sender = sender;
    saved.receiver = receiver;
    return saved;
  }

  async getConversation(userId1: string, userId2: string) {
    return this.dmRepository.find({
      where: [
        { sender: { id: userId1 }, receiver: { id: userId2 } },
        { sender: { id: userId2 }, receiver: { id: userId1 } },
      ],
      order: { createdAt: 'ASC' },
      relations: ['sender', 'receiver'],
    });
  }

  async getRecentChats(userId: string) {
    const messages = await this.dmRepository.find({
      where: [{ sender: { id: userId } }, { receiver: { id: userId } }],
      order: { createdAt: 'DESC' },
      relations: ['sender', 'receiver'],
    });

    const chatPartners = new Map();
    messages.forEach(msg => {
      const partner = msg.sender.id === userId ? msg.receiver : msg.sender;
      if (!chatPartners.has(partner.id)) {
        chatPartners.set(partner.id, {
          partnerId: partner.id,
          partnerNickname: partner.nickname || partner.username,
          lastMessage: msg.content,
          lastMessageAt: msg.createdAt,
          unreadCount: msg.receiver.id === userId && !msg.isRead ? 1 : 0,
        });
      } else if (msg.receiver.id === userId && !msg.isRead) {
        const existing = chatPartners.get(partner.id);
        existing.unreadCount += 1;
      }
    });

    return Array.from(chatPartners.values());
  }

  async markAsRead(userId: string, partnerId: string) {
    await this.dmRepository
      .createQueryBuilder()
      .update(DirectMessage)
      .set({ isRead: true })
      .where('receiverId = :userId AND senderId = :partnerId AND isRead = false', { userId, partnerId })
      .execute();
  }
}
