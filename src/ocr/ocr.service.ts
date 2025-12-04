import { Injectable, Logger } from '@nestjs/common';
import * as Tesseract from 'tesseract.js';

@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);

  async recognizeText(imagePath: string): Promise<string> {
    try {
      this.logger.log(`Starting OCR for image: ${imagePath}`);
      const result = await Tesseract.recognize(imagePath, 'tur+eng', {
        logger: (m: any) => this.logger.debug(m),
      });
      
      return result.data.text;
    } catch (error) {
      this.logger.error('OCR Error:', error);
      throw new Error('Failed to process image');
    }
  }
}
