import { Injectable } from '@nestjs/common';
import { GoogleGenerativeAI } from '@google/generative-ai';

@Injectable()
export class ChatService {
  private model;

  constructor() {
    const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '');
    this.model = genAI.getGenerativeModel({ model: 'gemini-2.5-pro' });
  }

  async getChatResponse(prompt: string): Promise<string> {
    try {
      const result = await this.model.generateContent(`
        Sen bir KPSS akıllı çalışma asistanısın.
        Kullanıcıdan gelen mesaj:
        "${prompt}"
        
        Cevabını sade, açıklayıcı ve motive edici şekilde ver.
      `);

      return result.response.text();
    } catch (error) {
      console.error('Gemini chat error:', error);
      throw new Error('Gemini servisiyle iletişim kurulamadı.');
    }
  }
}
