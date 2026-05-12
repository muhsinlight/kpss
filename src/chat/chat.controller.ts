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
  async sendDM(
    @Req() req: any,
    @Res() res: Response,
    @Param('receiverId') receiverId: string,
    @Body('content') content: string,
  ) {
    try {
      if (!content?.trim()) {
        return errorResponse(res, 'Mesaj boş olamaz', HttpStatus.BAD_REQUEST);
      }
      const message = await this.chatService.sendDirectMessage(req.user.sub, receiverId, content);
      return successResponse(res, message, 'Mesaj gönderildi', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('dm/:partnerId')
  async getConversation(
    @Req() req: any,
    @Res() res: Response,
    @Param('partnerId') partnerId: string,
  ) {
    try {
      const messages = await this.chatService.getConversation(req.user.sub, partnerId);
      const formatted = messages.map(msg => ({
        id: msg.id,
        senderId: msg.sender.id,
        senderName: msg.sender.nickname || msg.sender.username,
        content: msg.content,
        isRead: msg.isRead,
        createdAt: msg.createdAt,
      }));
      return successResponse(res, formatted, 'Konuşma yüklendi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('recent-chats')
  async getRecentChats(@Req() req: any, @Res() res: Response) {
    try {
      const chats = await this.chatService.getRecentChats(req.user.sub);
      return successResponse(res, chats, 'Son sohbetler');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('dm/:partnerId/read')
  async markAsRead(
    @Req() req: any,
    @Res() res: Response,
    @Param('partnerId') partnerId: string,
  ) {
    try {
      await this.chatService.markAsRead(req.user.sub, partnerId);
      return successResponse(res, null, 'Okundu olarak işaretlendi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('ai')
  async getAiChatResponse(@Body('prompt') prompt: string, @Req() req: any, @Res() res: Response) {
    try {
      const result = await this.chatService.getChatResponse(prompt, req.user?.sub);
      return successResponse(res, result, 'AI yanıtı');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
