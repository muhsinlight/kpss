import { Injectable, Logger } from '@nestjs/common';
import { GeminiService } from '../chat/gemini.service';
import * as path from 'path';
import * as fs from 'fs';
@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);
  constructor(private readonly geminiService: GeminiService) {}
  async recognizeText(imagePath: string): Promise<string> {
    try {
      this.logger.log(`Starting OCR with Gemini Vision for image: ${imagePath}`);
      if (!fs.existsSync(imagePath)) {
        throw new Error(`File not found: ${imagePath}`);
      }
      const fileStat = fs.statSync(imagePath);
      const MAX_FILE_SIZE = 10 * 1024 * 1024;
      if (fileStat.size > MAX_FILE_SIZE) {
        throw new Error(`File too large (${(fileStat.size / 1024 / 1024).toFixed(1)}MB). Maximum allowed: 10MB.`);
      }
      const fileData = fs.readFileSync(imagePath);
      const mimeType = this.getMimeType(imagePath);
      const text = await this.geminiService.recognizeImage(fileData, mimeType);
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
      case '.png':
        return 'image/png';
      case '.jpeg':
      case '.jpg':
        return 'image/jpeg';
      case '.webp':
        return 'image/webp';
      case '.heic':
        return 'image/heic';
      case '.heif':
        return 'image/heif';
      default:
        return 'image/jpeg';
    }
  }
}
