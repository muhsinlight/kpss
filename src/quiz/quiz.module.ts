import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuizController } from './quiz.controller';
import { QuizService } from './quiz.service';
import { ChatModule } from '../chat/chat.module';
import { UserTopicPerformance } from './entities/user-topic-performance.entity';
import { Question } from '../trial-exam/model/question.model';
import { MathQuestion } from '../math-questions/entities/math-question.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([UserTopicPerformance, Question, MathQuestion]),
    ChatModule
  ],
  providers: [QuizService],
  controllers: [QuizController],
  exports: [QuizService],
})
export class QuizModule {}