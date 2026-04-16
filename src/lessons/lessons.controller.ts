import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Res,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { LessonsService } from './lessons.service';
import { Response } from 'express';
import { R2StorageService } from '../storage/r2-storage.service';

@Controller('lessons')
export class LessonsController {
  constructor(
    private readonly lessonsService: LessonsService,
    private readonly r2StorageService: R2StorageService,
  ) {}

  @Get('topic/:id/note')
  async getTopicNote(
    @Param('id', ParseIntPipe) id: number,
    @Query('forceAi') forceAi?: string,
  ) {
    return this.lessonsService.getTopicNoteWithAI(id, this.parseBoolean(forceAi));
  }

  @Get('topic/:id/audio')
  async getTopicAudio(@Param('id', ParseIntPipe) id: number) {
    return this.lessonsService.getTopicAudio(id);
  }

  @Get('proxy-audio')
  async proxyAudio(@Query('url') url: string, @Res() res: Response) {
    if (!url) {
      throw new BadRequestException('URL is required');
    }

    try {
      const key = this.extractR2Key(url);
      const stream = await this.r2StorageService.getFile(key);

      this.setAudioHeaders(res);
      stream.pipe(res);
    } catch (error: any) {
      console.error(`Proxy Error for URL: ${url}`, error.message);
      throw new InternalServerErrorException('Proxy error: ' + error.message);
    }
  }

  @Get()
  async getLessons() {
    return this.lessonsService.findAll();
  }

  @Get(':id/topics')
  async getTopicsByLesson(@Param('id', ParseIntPipe) id: number) {
    return this.lessonsService.findTopicsByLesson(id);
  }
  private parseBoolean(value?: string): boolean {
    return value === 'true';
  }

  private extractR2Key(url: string): string {
    if (url.includes('.r2.dev/')) {
      return url.split('.r2.dev/')[1];
    }

    if (url.includes('.cloudflarestorage.com/')) {
      const parts = url.split('.com/')[1].split('/');
      parts.shift(); 
      return parts.join('/');
    }

    return url;
  }

  private setAudioHeaders(res: Response) {
    res.set({
      'Content-Type': 'audio/mpeg',
      'Transfer-Encoding': 'chunked',
    });
  }
}