import { Injectable, Logger } from '@nestjs/common';
import * as Tesseract from 'tesseract.js';
import * as sharp from 'sharp';
import * as path from 'path';
import * as fs from 'fs';

@Injectable()
export class OcrService {
  private readonly logger = new Logger(OcrService.name);

  async recognizeText(imagePath: string): Promise<string> {
    try {
      this.logger.log(`Starting OCR for image: ${imagePath}`);
      
      // Image Preprocessing
      const processedImagePath = await this.preprocessImage(imagePath);

      const result = await Tesseract.recognize(processedImagePath, 'tur+eng', {
        logger: (m: any) => this.logger.debug(m),
      });

      // Cleanup processed image
      if (processedImagePath !== imagePath && fs.existsSync(processedImagePath)) {
        fs.unlinkSync(processedImagePath);
      }
      
      return result.data.text;
    } catch (error) {
      this.logger.error('OCR Error:', error);
      throw new Error('Failed to process image');
    }
  }

  private async preprocessImage(imagePath: string): Promise<string> {
    try {
      const ext = path.extname(imagePath);
      const outputDir = path.dirname(imagePath);
      const processedPath = path.join(outputDir, `processed_${Date.now()}${ext}`);

      // Sharp using default import or the one that works in commonjs/esm mix
      const sharpProcessor = (sharp.default || sharp) as any;

      await sharpProcessor(imagePath)
        .grayscale() // Gri tonlamaya çevir
        .normalize() // Kontrastı düzelt
        .threshold(140) // Siyah-beyaz eşiği uygula (180 çok yüksekti)
        .sharpen() // Keskinleştir
        .toFile(processedPath);

      this.logger.log(`Preprocessed image saved to: ${processedPath}`);
      return processedPath;
    } catch (error: any) {
      this.logger.warn(`Preprocessing failed, using original image: ${error.message}`);
      return imagePath;
    }
  }
}
