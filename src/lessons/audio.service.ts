import { Injectable, Logger } from '@nestjs/common';
import * as googleTTS from 'google-tts-api';
import { R2StorageService } from '../storage/r2-storage.service';

@Injectable()
export class AudioService {
  private readonly logger = new Logger(AudioService.name);

  constructor(private readonly r2StorageService: R2StorageService) {}

  async generateAndUploadAudio(text: string, fileName: string): Promise<string> {
    try {
      // Clean text from markdown if any
      const cleanText = text.replace(/[*#_`]/g, '').trim();

      if (!cleanText) {
        throw new Error('Text to speak is empty');
      }

      this.logger.log(`Generating audio for text (length: ${cleanText.length})...`);

      // google-tts-api automatically handles splitting into 200 character chunks
      const results = await googleTTS.getAllAudioBase64(cleanText, {
        lang: 'tr',
        slow: false,
        host: 'https://translate.google.com',
      });

      // Combine all base64 chunks into one Buffer
      const buffers = results.map(result => Buffer.from(result.base64, 'base64'));
      const finalBuffer = Buffer.concat(buffers);

      const audioUrl = await this.r2StorageService.uploadFile(
        finalBuffer,
        `audio/${fileName}.mp3`,
        'audio/mpeg'
      );

      return audioUrl;
    } catch (error) {
      this.logger.error(`Free TTS audio generation/upload failed:`, error);
      throw error;
    }
  }
}
