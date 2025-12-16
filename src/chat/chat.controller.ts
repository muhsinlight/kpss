import { Controller, Post, Body, UseGuards, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from 'src/auth/jwt-auth.guard';
import { successResponse, errorResponse } from 'src/common/utils/response';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Res() res: Response, @Body('message') message: string) {
    try {
      if (!message) {
        return errorResponse(res, 'Mesaj alanı boş olamaz', HttpStatus.BAD_REQUEST);
      }

      const chatResponse = await this.chatService.getChatResponse(message);
      return successResponse(res, { reply: chatResponse.reply, model: chatResponse.model }, 'Yanıt oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Sohbet sırasında hata oluştu');
    }
  }
}
