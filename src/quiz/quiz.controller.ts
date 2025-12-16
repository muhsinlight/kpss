import { Controller, Post, Body, UseGuards, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { GeminiService } from '../chat/gemini.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('quiz')
@UseGuards(JwtAuthGuard)
export class QuizController {
  constructor(private readonly geminiService: GeminiService) {}

  @Post('generate')
  async generateQuiz(@Res() res: Response, @Body('topic') topic: string) {
    try {
      const result = await this.geminiService.generateQuestion(topic);
      return successResponse(res, result, 'Soru başarıyla oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Soru oluşturulurken bir hata oluştu');
    }
  }
}
