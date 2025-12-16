import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { GamificationService } from './gamification.service';
import { GamificationController } from './gamification.controller';
import { DailyGoal } from './daily-goal.entity';
import { User } from '../users/user.entity';


import { XpSystem } from './xp-system';
import { StudyGoalHandler } from './handlers/study-goal.handler';
import { QuestionGoalHandler } from './handlers/question-goal.handler';

@Module({
  imports: [TypeOrmModule.forFeature([DailyGoal, User])],
  controllers: [GamificationController],
  providers: [GamificationService, XpSystem, StudyGoalHandler, QuestionGoalHandler],
  exports: [GamificationService],
})
export class GamificationModule {}
