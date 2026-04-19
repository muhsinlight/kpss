import { Controller, Post, Body, Get, UseGuards, Request, Res } from '@nestjs/common';
import { Response } from 'express';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('stats')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Post('add')
  async addResult(
    @Res() res: Response,
    @Request() req: any,
    @Body() body: { lesson: string; correct: number; incorrect: number; empty: number; topic?: string }
  ) {
    try {
      const result = await this.statsService.addResult(
        req.user,
        body.lesson,
        body.correct,
        body.incorrect,
        body.empty,
        body.topic
      );
      if (body.topic) {
        await this.statsService.updateTopicPerformance(req.user, body.lesson as any, body.topic, {
          correct: body.correct,
          incorrect: body.incorrect,
          empty: body.empty,
        });
      }

      return successResponse(res, result, 'İstatistik başarıyla eklendi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'İstatistik eklenirken hata oluştu');
    }
  }

  @Get('my-stats')
  async getMyStats(@Res() res: Response, @Request() req: any) {
    try {
      const userId = req.user.id || req.user.userId || req.user.sub;
      const stats = await this.statsService.getUserStats(userId);
      return successResponse(res, stats, 'İstatistikler getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'İstatistikler alınırken hata oluştu');
    }
  }

  @Post('study-time')
  async addStudyTime(@Res() res: Response, @Request() req: any, @Body('seconds') seconds: number) {
    try {
      const result = await this.statsService.addStudyTime(req.user, seconds);
      return successResponse(res, result, result.message);
    } catch (error: any) {
      return errorResponse(res, error.message || 'Süre eklenirken hata oluştu');
    }
  }
}
