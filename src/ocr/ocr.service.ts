import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import * as ocr from '@paddlejs-models/ocr';

@Injectable()
export class OcrService implements OnModuleInit {
  private readonly logger = new Logger(OcrService.name);

  async onModuleInit() {
    try {
      // PaddleJS models usually require initialization
      await ocr.init();
      this.logger.log('PaddleOCR initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize PaddleOCR', error);
    }
  }

  async recognizeText(imagePath: string): Promise<string> {
    try {
      const result = await ocr.recognize(imagePath);
      return result.text;
    } catch (error) {
      this.logger.error('OCR Error:', error);
      throw new Error('Failed to process image');
    }
  }
}
