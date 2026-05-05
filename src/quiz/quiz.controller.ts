import { Controller, Post, Get, Body, UseGuards, Res, Req } from '@nestjs/common';
import { Response } from 'express';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { GeminiService } from '../chat/gemini.service';
import { QuizService } from './quiz.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('quiz')
@UseGuards(JwtAuthGuard, ThrottlerGuard)
export class QuizController {
  constructor(
    private readonly geminiService: GeminiService,
    private readonly quizService: QuizService,
  ) {}

  @Throttle({ default: { limit: 20, ttl: 3600000 } })
  @Post('generate')
  async generateQuiz(@Res() res: Response, @Body('topic') topic: string) {
    try {
      const result = await this.geminiService.generateQuestion(topic);
      return successResponse(res, result, 'Soru başarıyla oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Soru oluşturulurken bir hata oluştu');
    }
  }

  @Get('adaptive')
  async getAdaptiveQuiz(@Res() res: Response, @Req() req: any) {
    try {
      const userId = req.user.userId;
      const questions = await this.quizService.getAdaptiveQuiz(userId);
      return successResponse(res, { questions }, 'Adaptif sınav başarıyla oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Sınav oluşturulurken bir hata oluştu');
    }
  }

  @Post('submit')
  async submitResults(
    @Res() res: Response,
    @Req() req: any,
    @Body('results') results: { questionId: string; isCorrect: boolean }[],
  ) {
    try {
      const userId = req.user.userId;
      await this.quizService.submitResult(userId, results);
      return successResponse(res, null, 'Sınav sonuçları kaydedildi, performans güncellendi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Sonuçlar kaydedilirken bir hata oluştu');
    }
  }
}