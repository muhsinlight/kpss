import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';

export interface GeminiResponse {
  text: string;
  model: string;
}

@Injectable()
export class GeminiService {
  private genAI?: GoogleGenerativeAI;
  private model?: any;
  private readonly logger = new Logger(GeminiService.name);
  private readonly modelName = 'gemini-2.5-flash';

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({ model: this.modelName });
      this.logger.log(`Initialized with model: ${this.modelName}`);
    } else {
      this.logger.warn('GEMINI_API_KEY is not defined in environment variables.');
    }
  }

  async generateResponse(prompt: string): Promise<GeminiResponse> {
    if (!this.genAI || !this.model) {
      return {
        text: 'Gemini API key is not configured. Please check your server settings.',
        model: 'none',
      };
    }

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;

      return {
        text: response.text(),
        model: this.modelName,
      };
    } catch (error: any) {
      this.logger.error(`Error generating content from Gemini:`, error);
      return {
        text: `Gemini Error: ${error.message}`,
        model: this.modelName,
      };
    }
  }
}
