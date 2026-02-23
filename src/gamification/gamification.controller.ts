import { Controller, Get, Post, Request, Res, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { errorResponse, successResponse } from '../common/utils/response';
import { GamificationService } from './gamification.service';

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

  @Post('update-progress')
  async updateProgress(@Res() res: Response, @Request() req: any) {
    try {
      const { type, amount } = req.body;
      const results = await this.gamificationService.updateProgress(req.user, type, amount);
      return successResponse(res, results, 'İlerleme güncellendi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'İlerleme güncellenirken hata oluştu');
    }
  }

  @Get('leaderboard')
  async getLeaderboard(@Res() res: Response) {
    try {
      const leaderboard = await this.gamificationService.getLeaderboard();
      return successResponse(res, leaderboard, 'Liderlik tablosu getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Liderlik tablosu alınırken hata oluştu');
    }
  }
}
