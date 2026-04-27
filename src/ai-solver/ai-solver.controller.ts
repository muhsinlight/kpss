import { Controller, Post, Body, UseGuards, Res, UseInterceptors, UploadedFile } from '@nestjs/common';
import { Response } from 'express';
import { FileInterceptor } from '@nestjs/platform-express';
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

  @Post('smart-practice')
  @UseInterceptors(FileInterceptor('image'))
  async smartPractice(
    @Res() res: Response,
    @UploadedFile() file: Express.Multer.File,
    @Body('message') message?: string,
  ) {
    try {
      if (!file) {
        return errorResponse(res, 'Lütfen bir soru görseli yükleyin');
      }

      const result = await this.aiSolverService.smartPractice(file.buffer, file.mimetype, message);
      return successResponse(res, result, 'Benzer sorular başarıyla oluşturuldu');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Benzer sorular oluşturulurken bir hata oluştu');
    }
  }
}
