import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as googleTTS from 'google-tts-api';
import { FishAudioClient } from 'fish-audio';
import { R2StorageService } from '../storage/r2-storage.service';
@Injectable()
export class AudioService {
  private readonly logger = new Logger(AudioService.name);
  private fishAudio: FishAudioClient | null = null;

  constructor(
    private readonly r2StorageService: R2StorageService,
    private readonly configService: ConfigService,
  ) {
    const apiKey = this.configService.get<string>('FISH_API_KEY');
    if (apiKey) {
      this.fishAudio = new FishAudioClient({ apiKey });
    }
  }

  async generateAndUploadAudio(
    text: string,
    fileName: string,
    isPremium: boolean = false,
  ): Promise<string> {
    try {
      const cleanText = text.replace(/[*#_`]/g, '').trim();
      if (!cleanText) {
        throw new Error('Text to speak is empty');
      }

      if (isPremium && this.fishAudio) {
        return await this.generatePremiumAudio(cleanText, fileName);
      }

      return await this.generateStandardAudio(cleanText, fileName);
    } catch (error) {
      this.logger.error(`Audio generation/upload failed:`, error);
      throw error;
    }
  }

  private async generateStandardAudio(text: string, fileName: string): Promise<string> {
    this.logger.log(`Generating standard audio (Google TTS)...`);
    const results = await googleTTS.getAllAudioBase64(text, {
      lang: 'tr',
      slow: false,
      host: 'https://translate.google.com',
    });

    const buffers = results.map((result) => Buffer.from(result.base64, 'base64'));
    const finalBuffer = Buffer.concat(buffers);

    return await this.r2StorageService.uploadFile(
      finalBuffer,
      `audio/standard/${fileName}.mp3`,
      'audio/mpeg',
    );
  }

  private async generatePremiumAudio(text: string, fileName: string): Promise<string> {
    this.logger.log(`Generating premium audio (Fish Speech)...`);
    if (!this.fishAudio) throw new Error('Fish Audio client not initialized');

    const audioStream = await this.fishAudio.textToSpeech.convert({
      text: text,
      format: 'mp3',
    });

    // Stream'i ArrayBuffer'a, oradan da Node.js Buffer'ına çeviriyoruz
    const arrayBuffer = await new Response(audioStream as any).arrayBuffer();
    const finalBuffer = Buffer.from(arrayBuffer);

    return await this.r2StorageService.uploadFile(
      finalBuffer,
      `audio/premium/${fileName}.mp3`,
      'audio/mpeg',
    );
  }
}
