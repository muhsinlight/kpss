import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lesson } from './entities/lesson.entity';
import { Topic } from './entities/topic.entity';
import { LessonsService } from './lessons.service';

import { ChatModule } from '../chat/chat.module';
import { Question } from '../trial-exam/model/question.model';

import { LessonsController } from './lessons.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([Lesson, Topic, Question]),
    ChatModule
  ],
  controllers: [LessonsController],
  providers: [LessonsService],
  exports: [LessonsService],
})
export class LessonsModule {}
