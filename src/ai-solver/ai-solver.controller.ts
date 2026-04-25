import { Controller, Post, Body, UseGuards, Res } from '@nestjs/common';
import { Response } from 'express';
import { AiSolverService } from './ai-solver.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('ai-solver')
@UseGuards(JwtAuthGuard)
export class AiSolverController {
  constructor(private readonly aiSolverService: AiSolverService) {}

  @Post('solve')
  async solve(@Res() res: Response, @Body('questionId') questionId: string) {
    try {
      const solution = await this.aiSolverService.solveQuestion(questionId);
      return successResponse(res, { solution }, 'Çözüm başarıyla getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Çözüm oluşturulurken bir hata oluştu');
    }
  }
}
