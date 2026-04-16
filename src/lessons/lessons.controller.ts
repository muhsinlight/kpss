import { Controller, Get, Param, ParseIntPipe, Query } from '@nestjs/common';
import { LessonsService } from './lessons.service';

@Controller('lessons')
export class LessonsController {
  constructor(private readonly lessonsService: LessonsService) {}

  @Get('topic/:id/note')
  async getTopicNote(
    @Param('id', ParseIntPipe) id: number,
    @Query('forceAi') forceAi?: string,
  ) {
    const isForceAi = forceAi === 'true';
    return this.lessonsService.getTopicNoteWithAI(id, isForceAi);
  }

  @Get('topic/:id/audio')
  async getTopicAudio(@Param('id', ParseIntPipe) id: number) {
    return this.lessonsService.getTopicAudio(id);
  }

  @Get()
  async getLessons() {
    return this.lessonsService.findAll();
  }

  @Get(':id/topics')
  async getTopicsByLesson(@Param('id', ParseIntPipe) id: number) {
    return this.lessonsService.findTopicsByLesson(id);
  }
}
