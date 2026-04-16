import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { GeminiService } from './gemini.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { AuthModule } from '../auth/auth.module';
import { ProfileModule } from '../profile/profile.module';
import { MathQuestionsModule } from '../math-questions/math-questions.module';

@Module({
  imports: [AuthModule, ProfileModule, MathQuestionsModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, GeminiService],
  exports: [ChatService, GeminiService],
})
export class ChatModule {}

