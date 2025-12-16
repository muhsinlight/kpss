import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamResult } from './exam-result.entity';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';


import { StudyDuration } from './study-duration.entity';

@Module({
  imports: [TypeOrmModule.forFeature([ExamResult, StudyDuration])],
  controllers: [StatsController],
  providers: [StatsService],
  exports: [StatsService],
})
export class StatsModule {}
