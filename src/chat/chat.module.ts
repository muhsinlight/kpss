import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { GeminiService } from './gemini.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { AuthModule } from '../auth/auth.module';
import { ProfileModule } from '../profile/profile.module';

@Module({
  imports: [AuthModule, ProfileModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, GeminiService],
  exports: [ChatService, GeminiService],
})
export class ChatModule {}

