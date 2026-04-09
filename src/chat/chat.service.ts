import { Injectable, Optional } from '@nestjs/common';
import { GeminiService } from './gemini.service';
import { ProfileService } from '../profile/profile.service';

@Injectable()
export class ChatService {
  constructor(
    private readonly geminiService: GeminiService,
    @Optional() private readonly profileService: ProfileService,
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

    const enrichedPrompt = `
      Sen bir KPSS akıllı çalışma asistanısın.
      ${profileContext ? profileContext + '\n' : ''}Kullanıcıdan gelen mesaj:
      "${prompt}"

      Cevabını sade, açıklayıcı ve motive edici şekilde ver.
    `;
    const response = await this.geminiService.generateResponse(enrichedPrompt);
    return {
      reply: response.text,
      model: response.model,
    };
  }
}
