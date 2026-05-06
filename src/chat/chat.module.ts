import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { GeminiService } from './gemini.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { AuthModule } from '../auth/auth.module';
import { ProfileModule } from '../profile/profile.module';
import { MathQuestionsModule } from '../math-questions/math-questions.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DirectMessage } from './entities/direct-message.entity';
import { User } from '../users/user.entity';

@Module({
  imports: [AuthModule, ProfileModule, MathQuestionsModule, TypeOrmModule.forFeature([DirectMessage, User])],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, GeminiService],
  exports: [ChatService, GeminiService],
})
export class ChatModule {}
