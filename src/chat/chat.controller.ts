import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { ChatService } from './chat.service';
import { ApiResponse } from 'src/common/responses/api-response';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Body('message') message: string) {
    if (!message) {
      return new ApiResponse()
        .error('Mesaj alanı boş olamaz')
        .setData(null)
        .build();
    }

    const chatResponse = await this.chatService.getChatResponse(message);
    return new ApiResponse()
      .setData({ reply: chatResponse.reply, model: chatResponse.model })
      .success('Yanıt oluşturuldu')
      .build();
  }
}
