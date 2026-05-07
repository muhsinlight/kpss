import {
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Query,
  Res,
  BadRequestException,
  InternalServerErrorException,
  UseGuards,
  Req,
} from '@nestjs/common';
import { LessonsService } from './lessons.service';
import { Response, Request } from 'express';
import { R2StorageService } from '../storage/r2-storage.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Controller('lessons')
export class LessonsController {
  constructor(
    private readonly lessonsService: LessonsService,
    private readonly r2StorageService: R2StorageService
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('topic/:id/note')
  async getTopicNote(
    @Param('id', ParseIntPipe) id: number,
    @Query('forceAi') forceAi?: string,
    @Req() req?: any,
  ) {
    return this.lessonsService.getTopicNoteWithAI(
      id,
      this.parseBoolean(forceAi),
      req?.user?.userId,
    );
  }

  @UseGuards(JwtAuthGuard)
  @Get('topic/:id/audio')
  async getTopicAudio(@Param('id', ParseIntPipe) id: number, @Req() req?: any) {
    return this.lessonsService.getTopicAudio(id, req?.user?.userId);
  }

  @Get('proxy-audio')
  async proxyAudio(@Query('url') url: string, @Res() res: Response) {
    if (!url) {
      throw new BadRequestException('URL is required');
    }
    try {
      const key = this.extractR2Key(url);
      
      const stream = await this.r2StorageService.getFile(key);
      
      res.set({
        'Content-Type': 'audio/mpeg',
        'Accept-Ranges': 'bytes',
        'Cache-Control': 'no-cache',
      });
      
      stream.pipe(res);
    } catch (error: any) {
      throw new InternalServerErrorException('Proxy error: ' + error.message);
    }
  }

  @UseGuards(JwtAuthGuard)
  @Get()
  async getLessons() {
    return this.lessonsService.findAll();
  }

  @UseGuards(JwtAuthGuard)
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
