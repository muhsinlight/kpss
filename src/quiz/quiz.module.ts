import { Module } from '@nestjs/common';
import { QuizController } from './quiz.controller';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [ChatModule], 
  controllers: [QuizController],
})
export class QuizModule {}
