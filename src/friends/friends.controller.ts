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
import { FriendsService } from './friends.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';
@Controller('friends')
@UseGuards(JwtAuthGuard)
export class FriendsController {
  constructor(private readonly friendsService: FriendsService) {}
  @Get('me/nickname')
  async getMyNickname(@Req() req: any, @Res() res: Response) {
    try {
      const nickname = await this.friendsService.ensureNickname(req.user.sub);
      return successResponse(res, { nickname }, 'Nickname getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Get('search')
  async searchUsers(@Req() req: any, @Res() res: Response, @Query('q') query: string) {
    try {
      const results = await this.friendsService.searchByNickname(query, req.user.sub);
      return successResponse(res, results, 'Arama sonuçları');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Post('request')
  async sendRequest(@Req() req: any, @Res() res: Response, @Body('nickname') nickname: string) {
    try {
      if (!nickname) {
        return errorResponse(res, 'Nickname gerekli', HttpStatus.BAD_REQUEST);
      }
      const friendship = await this.friendsService.sendRequest(req.user.sub, nickname);
      return successResponse(res, { friendshipId: friendship.id }, 'Arkadaşlık isteği gönderildi', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Post(':id/accept')
  async acceptRequest(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      await this.friendsService.acceptRequest(id, req.user.sub);
      return successResponse(res, null, 'Arkadaşlık isteği kabul edildi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Post(':id/reject')
  async rejectRequest(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      await this.friendsService.rejectRequest(id, req.user.sub);
      return successResponse(res, null, 'Arkadaşlık isteği reddedildi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Get()
  async getFriends(@Req() req: any, @Res() res: Response) {
    try {
      const friends = await this.friendsService.getFriends(req.user.sub);
      return successResponse(res, friends, 'Arkadaş listesi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Get('requests')
  async getPendingRequests(@Req() req: any, @Res() res: Response) {
    try {
      const requests = await this.friendsService.getPendingRequests(req.user.sub);
      const mapped = requests.map((r) => ({
        friendshipId: r.id,
        from: {
          id: r.requester.id,
          nickname: r.requester.nickname,
          level: r.requester.level,
        },
        sentAt: r.createdAt,
      }));
      return successResponse(res, mapped, 'Bekleyen istekler');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Delete(':id')
  async removeFriend(@Req() req: any, @Res() res: Response, @Param('id') id: string) {
    try {
      await this.friendsService.removeFriend(id, req.user.sub);
      return successResponse(res, null, 'Arkadaş silindi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}