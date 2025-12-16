import { Controller, Post, Body, Get, UseGuards, Request } from '@nestjs/common';
import { StatsService } from './stats.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard'; // Assuming you have this

@Controller('stats')
@UseGuards(JwtAuthGuard)
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Post('add')
  async addResult(@Request() req: any, @Body() body: { lesson: string; correct: number; incorrect: number; empty: number; topic?: string }) {
    return this.statsService.addResult(req.user, body.lesson, body.correct, body.incorrect, body.empty, body.topic);
  }

  @Get('my-stats')
  async getMyStats(@Request() req: any) {
    return this.statsService.getUserStats(req.user.id);
  }
}
