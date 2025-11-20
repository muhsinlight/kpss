import { Injectable } from '@nestjs/common';
import { GeminiService } from './gemini.service';

@Injectable()
export class ChatService {
  constructor(private readonly geminiService: GeminiService) {}

  async getChatResponse(prompt: string): Promise<{ reply: string; model: string }> {
    const enrichedPrompt = `
      Sen bir KPSS akıllı çalışma asistanısın.
      Kullanıcıdan gelen mesaj:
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
