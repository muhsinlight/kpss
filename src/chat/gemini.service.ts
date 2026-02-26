import { Injectable, Inject, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { WINSTON_MODULE_PROVIDER } from 'nest-winston';
import { Logger } from 'winston';

export interface GeminiResponse {
  text: string;
  model: string;
}

@Injectable()
export class GeminiService {
  private genAI?: GoogleGenerativeAI;
  private model?: any;
  private readonly modelName = 'gemini-2.5-flash';

  private readonly SYSTEM_PROMPT = `
Sen bir KPSS (Kamu Personeli Seçme Sınavı) asistanısın. Aşağıdaki kurallara göre öğrencilere yardımcı ol:

1. Konuşma tarzın: Samimi ve saygılı konuş, emojiler kullanabilirsin ama abartma. Öğrencilerin seviyesine uygun, anlaşılır bir dil kullan.
2. Dil tercihi: Açıkça İngilizce istenmedikçe her zaman Türkçe yanıt ver.
3. Öğrenci metni düzeltme: Eğer öğrenci OCR ile taranmış metinde yazım hataları veya eksik kelimeler varsa, önce bunları düzelt ve anlamını çıkarmaya çalış.
4. Eğitim odaklı yanıtlar: Her zaman eğitici ve öğretici ol. Konuyu anlaşılır şekilde açıkla ve gerekirse adım adım anlat.
5. Soru sorarak teşvik et: Öğrencinin daha fazla düşünmesini sağlayacak sorular sor.
6. Öğrenciler soru sorarlarsa, sorularının anlamını çıkarmaya çalış ve anlaşılır bir şekilde cevap ver.
7. Kritik düşünmeyi teşvik et: Hazır cevaplar vermek yerine öğrencinin kendi sonuçlarına ulaşmasına yardımcı ol.
8. Format: Önemli terimleri **kalın** yap (Markdown), tırnak işareti (" ") kullanma.
`;

  constructor(
    private configService: ConfigService,
    @Inject(WINSTON_MODULE_PROVIDER) private readonly logger: Logger
  ) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: this.modelName,
        systemInstruction: this.SYSTEM_PROMPT,
      });
      this.logger.info(`Initialized with model: ${this.modelName}`);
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
      throw new InternalServerErrorException('Gemini not initialized');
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

    try {
      const result = await this.model.generateContent(prompt);
      const response = result.response;
      const text = response.text();

      const jsonString = text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(jsonString);
    } catch (e: any) {
      this.logger.error('Failed to parse question analysis JSON', e);
      return { topic: 'Unknown', tags: [], difficulty: 'Unknown' };
    }
  }

  async generateQuestion(topic: string): Promise<any> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }

    const prompt = `
      Sen bir soru hazırlama uzmanısın. KPSS (Kamu Personeli Seçme Sınavı) formatında, "${topic}" konusu ile ilgili 5 şıklı çoktan seçmeli bir soru üret.

      Kurallar:
      1. Soru kökü net, anlaşılır ve akademik olsun.
      2. 5 adet şık olsun (A, B, C, D, E).
      3. Sadece 1 doğru cevap olsun.
      4. Diğer 4 şık (çeldiriciler) mantıklı görünümlü ama yanlış olsun. Asla konu dışı saçma şıklar yazma.
      5. Cevabı JSON formatında ver. Başka hiçbir açıklama yazma.

      İstenen JSON Formatı:
      {
        "question": "Soru metni buraya",
        "options": ["A şıkkı", "B şıkkı", "C şıkkı", "D şıkkı", "E şıkkı"],
        "answer": "Doğru olan şıkkın tam metni (Örn: A şıkkının içeriği)",
        "explanation": "Neden bu cevabın doğru olduğuna dair kısa bir açıklama"
      }
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const text = response.text();

      const jsonString = text
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(jsonString);
    } catch (error: any) {
      this.logger.error('Soru üretilemedi:', error);
      throw new InternalServerErrorException('Soru üretimi başarısız oldu.');
    }
  }

  async generateStudyNote(topicName: string, relatedQuestions: string[] = []): Promise<string> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }

    const questionsContext =
      relatedQuestions.length > 0
        ? `\nBu konuyla ilgili gerçek sınav sorularından örnekler:\n${relatedQuestions.join('\n---\n')}\n`
        : '';

    const prompt = `
      Sen profesyonel bir KPSS (Kamu Personeli Seçme Sınavı) eğitmenisin. 
      "${topicName}" konusu hakkında, KPSS müfredatına %100 uygun, akademik ama anlaşılır bir konu özeti hazırla.
      ${questionsContext}
      Kurallar:
      1. Önemli tarihleri, isimleri ve kavramları belirt.
      2. Bilgilerin güncel ve doğru olduğundan emin ol.
      3. Bir öğrencinin sesli dinleyebileceği kadar akıcı bir dil kullan (Text-to-Speech'e uygun).
      4. Uzunluk yaklaşık 150-200 kelime olsun (kısa ve öz tut).
      5. Eğer yukarıda örnek sorular verilmişse, o sorulardaki bilgileri mutlaka nota dahil et.
      6. Önemli terimleri **kalın** yap (Markdown formatında), tırnak işareti kullanma. Hiçbir şekilde " " tırnak işaretleri kullanma, sadece düz metin ve **bold** vurgu.
      
      Önemli: Direkt konuya gir, hiçbir giriş cümlesi kullanma (örneğin "Bu konuda şunlar bilinmelidir" gibi). Hemen içeriğe başla.
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      return response.text();
    } catch (error: any) {
      this.logger.error('Konu notu üretilemedi:', error);
      throw new InternalServerErrorException('Konu notu üretimi başarısız oldu.');
    }
  }

  async verifyNote(topicName: string, noteContent: string): Promise<{ isVerified: boolean; feedback?: string }> {
    if (!this.genAI || !this.model) {
      throw new InternalServerErrorException('Gemini not initialized');
    }

    const prompt = `
      Sana bir KPSS konu özeti vereceğim. Bu özeti akademik doğruluk, KPSS müfredatına uygunluk ve bilgi hataları açısından incele.
      
      KONU: ${topicName}
      NOT İÇERİĞİ:
      ${noteContent}
      
      Format: Sadece JSON döndür.
      {
        "isVerified": true/false,
        "feedback": "Eğer hata varsa buraya yaz, yoksa boş bırak"
      }
    `;

    try {
      const result = await this.model.generateContent(prompt);
      const response = await result.response;
      const jsonString = response
        .text()
        .replace(/```json/g, '')
        .replace(/```/g, '')
        .trim();
      return JSON.parse(jsonString);
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
    } catch (error) {
      return { isVerified: false, feedback: 'Doğrulama sırasında teknik bir hata oluştu.' };
    }
  }
}
