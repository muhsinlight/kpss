import { Controller, Post, Body, Req, Res, HttpStatus, UseGuards, Get, Param } from '@nestjs/common';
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

  @Post('dm/:receiverId')
  @UseGuards(JwtAuthGuard)
  async sendDM(
    @Req() req: any,
    @Param('receiverId') receiverId: string,
    @Body('content') content: string,
  ) {
    return this.chatService.sendDirectMessage(req.user, receiverId, content);
  }

  @Get('dm/:partnerId')
  @UseGuards(JwtAuthGuard)
  async getConversation(@Req() req: any, @Param('partnerId') partnerId: string) {
    return this.chatService.getConversation(req.user.userId, partnerId);
  }

  @Get('recent-chats')
  @UseGuards(JwtAuthGuard)
  async getRecentChats(@Req() req: any) {
    return this.chatService.getRecentChats(req.user.userId);
  }

  @Post('ai')
  async getAiChatResponse(@Body('prompt') prompt: string, @Req() req: any) {
    return this.chatService.getChatResponse(prompt, req.user?.userId);
  }
}
