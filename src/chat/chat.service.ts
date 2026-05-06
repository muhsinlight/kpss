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

  async sendDirectMessage(sender: User, receiverId: string, content: string) {
    const receiver = await this.userRepository.findOne({ where: { id: receiverId } });
    if (!receiver) throw new Error('Alıcı bulunamadı');

    const dm = this.dmRepository.create({
      sender,
      receiver,
      content,
    });
    return this.dmRepository.save(dm);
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
    // This is a simplified version: get all unique users the user has chatted with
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
          partner,
          lastMessage: msg.content,
          createdAt: msg.createdAt,
        });
      }
    });

    return Array.from(chatPartners.values());
  }
}
