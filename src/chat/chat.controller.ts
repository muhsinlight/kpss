import { Controller, Post, Body, UseGuards, Res, Req, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { ChatService } from './chat.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  @Post()
  async chat(@Req() req: any, @Res() res: Response, @Body('message') message: string) {
    try {
      if (!message) {
        return errorResponse(res, 'Mesaj alanı boş olamaz', HttpStatus.BAD_REQUEST);
      }

      const chatResponse = await this.chatService.getChatResponse(message, req.user?.sub);
      return successResponse(res, { reply: chatResponse.reply, model: chatResponse.model }, 'Yanıt oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Sohbet sırasında hata oluştu');
    }
  }
}
