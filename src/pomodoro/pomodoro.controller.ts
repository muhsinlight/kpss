import { Controller, Get, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { PomodoroService } from './pomodoro.service';
import { successResponse, errorResponse } from 'src/common/utils/response';

@Controller('pomodoro')
export class PomodoroController {
  constructor(private readonly pomodoroService: PomodoroService) {}

  @Get('config')
  getConfig(@Res() res: Response) {
    try {
      const config = this.pomodoroService.getConfig();
      return successResponse(res, config, 'Pomodoro ayarları hazır');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Ayarlar alınırken hata oluştu');
    }
  }

  @Get('phases')
  getPhases(@Res() res: Response, @Query('cycles') cycles?: string) {
    try {
      const cycleCount = Number.parseInt(cycles ?? '4', 10);
      const normalizedCycles = Number.isFinite(cycleCount) && cycleCount > 0 ? cycleCount : 4;
      const phases = this.pomodoroService.getPhases(normalizedCycles);
      return successResponse(res, { cycles: normalizedCycles, phases }, 'Pomodoro fazları hazır');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Fazlar oluşturulurken hata oluştu');
    }
  }
}
