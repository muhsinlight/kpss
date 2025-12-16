import { Controller, Get, UseGuards, Res, Request } from '@nestjs/common';
import { Response } from 'express';
import { GamificationService } from './gamification.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('gamification')
@UseGuards(JwtAuthGuard)
export class GamificationController {
  constructor(private readonly gamificationService: GamificationService) {}

  @Get('daily-goals')
  async getDailyGoals(@Res() res: Response, @Request() req: any) {
    try {
      const goals = await this.gamificationService.getDailyGoals(req.user);
      return successResponse(res, goals, 'Günlük görevler getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Görevler alınırken hata oluştu');
    }
  }
}
