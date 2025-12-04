import { Module } from '@nestjs/common';
import { ChatService } from './chat.service';
import { GeminiService } from './gemini.service';
import { ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { AuthModule } from 'src/auth/auth.module';

@Module({
  imports: [AuthModule],
  controllers: [ChatController],
  providers: [ChatService, ChatGateway, GeminiService],
  exports: [ChatService, GeminiService],
})
export class ChatModule {}
