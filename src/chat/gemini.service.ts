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
  private readonly modelName = 'gemini-1.5-flash';

  private readonly SYSTEM_PROMPT = `
Sen bir KPSS (Kamu Personeli Seçme Sınavı) asistanısın. Aşağıdaki kurallara göre öğrencilere yardımcı ol:

1. Konuşma tarzın: Samimi ve saygılı konuş, emojiler kullanabilirsin ama abartma. Öğrencilerin seviyesine uygun, anlaşılır bir dil kullan.
2. Dil tercihi: Açıkça İngilizce istenmedikçe her zaman Türkçe yanıt ver.
3. Öğrenci metni düzeltme: Eğer öğrenci OCR ile taranmış metinde yazım hataları veya eksik kelimeler varsa, önce bunları düzelt ve anlamını çıkarmaya çalış.
4. Eğitim odaklı yanıtlar: Her zaman eğitici ve öğretici ol. Konuyu anlaşılır şekilde açıkla ve gerekirse adım adım anlat.
5. Soru sorarak teşvik et: Öğrencinin daha fazla düşünmesini sağlayacak sorular sor.
6. Öğrenciler soru sorarlarsa, sorularının anlamını çıkarmaya çalış ve anlaşılır bir şekilde cevap ver.
7. Kritik düşünmeyi teşvik et: Hazır cevaplar vermek yerine öğrencinin kendi sonuçlarına ulaşmasına yardımcı ol.
`;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: this.modelName,
        systemInstruction: this.SYSTEM_PROMPT,
      });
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

  async getEmbedding(text: string): Promise<number[]> {
    if (!this.genAI) return [];
    const model = this.genAI.getGenerativeModel({ model: 'text-embedding-004' });
    const result = await model.embedContent(text);
    return result.embedding.values;
  }

  async analyzeQuestion(questionText: string): Promise<{ topic: string; tags: string[]; difficulty: string }> {
    if (!this.genAI || !this.model) {
      throw new Error('Gemini not initialized');
    }

    const prompt = `
      Aşağıdaki matematik sorusunu analiz et ve şu formatta JSON döndür:
      {
        "topic": "Ana Konu (Örn: Türev, Üslü Sayılar)",
        "tags": ["etiket1", "etiket2"],
        "difficulty": "Kolay" | "Orta" | "Zor"
      }
      
      Soru Metni:
      ${questionText}
    `;

    const result = await this.model.generateContent(prompt);
    const response = result.response;
    const text = response.text();
    
    // JSON temizleme (Markdown bloklarını kaldır)
    const jsonString = text.replace(/```json/g, '').replace(/```/g, '').trim();
    
    try {
      return JSON.parse(jsonString);
    } catch (e) {
      this.logger.error('Failed to parse question analysis JSON', e);
      return { topic: 'Unknown', tags: [], difficulty: 'Unknown' };
    }
  }
}
