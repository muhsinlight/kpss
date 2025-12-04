import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Lesson } from './entities/lesson.entity';
import { Topic } from './entities/topic.entity';
import { LessonsService } from './lessons.service';

@Module({
  imports: [TypeOrmModule.forFeature([Lesson, Topic])],
  providers: [LessonsService],
  exports: [LessonsService],
})
export class LessonsModule {}
