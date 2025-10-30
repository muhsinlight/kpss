import { Controller, Post, Body } from '@nestjs/common';
import { ChatService } from './chat.service';

@Controller('chat')
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Body('message') message: string) {
    if (!message) {
      return { error: 'Mesaj alanı boş olamaz' };
    }

    const reply = await this.chatService.getChatResponse(message);
    return { reply };
  }
}
