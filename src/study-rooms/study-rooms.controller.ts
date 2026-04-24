import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Req,
  Res,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import { StudyRoomsService } from './study-rooms.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateRoomDto } from './dto/create-room.dto';
import { successResponse, errorResponse } from '../common/utils/response';
@Controller('study-rooms')
@UseGuards(JwtAuthGuard)
export class StudyRoomsController {
  constructor(private readonly studyRoomsService: StudyRoomsService) {}
  @Post()
  async createRoom(@Req() req: any, @Res() res: Response, @Body() dto: CreateRoomDto) {
    try {
      const room = await this.studyRoomsService.createRoom(dto, req.user.sub);
      return successResponse(res, room, 'Oda oluşturuldu', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Get()
  async listRooms(
    @Res() res: Response,
    @Query('category') category?: string,
    @Query('topic') topic?: string,
  ) {
    try {
      const rooms = await this.studyRoomsService.listRooms(category, topic);
      return successResponse(res, rooms, 'Oda listesi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Get(':id')
  async getRoom(@Res() res: Response, @Param('id') id: string) {
    try {
      const room = await this.studyRoomsService.getRoomById(id);
      const members = await this.studyRoomsService.getRoomMembers(id);
      return successResponse(res, { ...room, members }, 'Oda detayı');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Get(':id/messages')
  async getMessages(@Res() res: Response, @Param('id') id: string) {
    try {
      const messages = await this.studyRoomsService.getMessages(id, 50);
      const mapped = messages.map((m) => ({
        id: m.id,
        content: m.content,
        type: m.type,
        senderId: m.senderId,
        senderNickname: m.sender?.nickname || m.sender?.username || 'Anonim',
        createdAt: m.createdAt,
      }));
      return successResponse(res, mapped, 'Mesaj geçmişi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Delete(':id')
  async deleteRoom(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      await this.studyRoomsService.deleteRoom(id, req.user.sub);
      return successResponse(res, null, 'Oda silindi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}