import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { MathSolverService } from './math-solver.service';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('math-solver')
export class MathSolverController {
  constructor(private readonly mathSolverService: MathSolverService) {}

  @Post('solve')
  async solve(@Res() res: Response, @Body('question') question: string) {
    try {
      const result = await this.mathSolverService.solveQuestion(question);
      return successResponse(res, result, 'Çözüm başarıyla oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Çözüm üretilirken bir hata oluştu');
    }
  }

  @Post('add-example')
  async addExample(@Res() res: Response, @Body() body: { question: string; solution: string }) {
    try {
      const result = await this.mathSolverService.addProblemToKnowledgeBase(body.question, body.solution);
      return successResponse(res, result, 'Örnek soru başarıyla eklendi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Örnek soru eklenirken bir hata oluştu');
    }
  }
}
