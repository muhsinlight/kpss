import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AiSolverService } from './ai-solver.service';
import { AiSolverController } from './ai-solver.controller';
import { Question } from '../trial-exam/model/question.model';
import { MathQuestion } from '../math-questions/entities/math-question.entity';
import { ChatModule } from '../chat/chat.module';

import { SmartPracticeSession } from './entities/smart-practice-session.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Question, MathQuestion, SmartPracticeSession]),
    ChatModule,
  ],
  providers: [AiSolverService],
  controllers: [AiSolverController],
  exports: [AiSolverService],
})
export class AiSolverModule {}
