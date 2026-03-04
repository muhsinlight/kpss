import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);
  private genAI?: GoogleGenerativeAI;
  private model?: any;

  constructor(private configService: ConfigService) {
    const apiKey = this.configService.get<string>('GEMINI_API_KEY');
    if (apiKey) {
      this.genAI = new GoogleGenerativeAI(apiKey);
      this.model = this.genAI.getGenerativeModel({
        model: 'gemini-2.5-flash',
        systemInstruction: `Sen bir OCR (Optical Character Recognition) asistanısın. Görevin, verilen görseldeki tüm metni en doğru şekilde dijital metne çevirmektir.
Sadece okunan metni döndür, başka hiçbir açıklama, yorum veya ek cümle yazma. Görsel bir matematik sorusuyorsa denklemleri, sembolleri ve sayıları düzgün bir formatta korumaya çalış.`,
      });
      this.logger.log('Gemini Vision initialized for OCR.');
    } else {
      this.logger.error('GEMINI_API_KEY is not defined. OCR Service will fail.');
    }
  }

  async recognizeText(imagePath: string): Promise<string> {
    if (!this.genAI || !this.model) {
      throw new Error('Gemini API is not configured.');
    }

    try {
      this.logger.log(`Starting OCR with Gemini Vision for image: ${imagePath}`);

      if (!fs.existsSync(imagePath)) {
        throw new Error(`File not found: ${imagePath}`);
      }

      const fileData = fs.readFileSync(imagePath);
      const mimeType = this.getMimeType(imagePath);

      const prompt = "Lütfen bu görseldeki tüm metni en hassas şekilde çıkar ve sadece çıkarılan metni ver.";
      
      const imagePart = {
        inlineData: {
          data: fileData.toString('base64'),
          mimeType: mimeType,
        },
      };

      const result = await this.model.generateContent([prompt, imagePart]);
      const response = await result.response;
      let text = response.text();

      // Clean up potential markdown blocks applied by Gemini
      text = text.replace(/```(txt|text)?/g, '').replace(/```/g, '').trim();

      this.logger.log(`OCR successfully completed with Gemini Vision.`);
      
      return text;
    } catch (error: any) {
      this.logger.error('Gemini Vision OCR Error:', error);
      throw new Error(`Failed to process image with Gemini Vision: ${error.message}`);
    }
  }

  private getMimeType(filePath: string): string {
    const ext = path.extname(filePath).toLowerCase();
    switch (ext) {
      case '.png': return 'image/png';
      case '.jpeg':
      case '.jpg': return 'image/jpeg';
      case '.webp': return 'image/webp';
      case '.heic': return 'image/heic';
      case '.heif': return 'image/heif';
      default: return 'image/jpeg'; // Default assumption
    }
  }
}
