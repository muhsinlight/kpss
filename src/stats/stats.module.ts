import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamResult } from './exam-result.entity';
import { StatsController } from './stats.controller';
import { StatsService } from './stats.service';
import { StudyDuration } from './study-duration.entity';
import { TopicPerformance } from './topic-performance.entity';
import { User } from '../users/user.entity';
import { GamificationModule } from '../gamification/gamification.module';

@Module({
  imports: [TypeOrmModule.forFeature([ExamResult, StudyDuration, User, TopicPerformance]), GamificationModule],
  controllers: [StatsController],
  providers: [StatsService],
  exports: [StatsService],
})
export class StatsModule {}
