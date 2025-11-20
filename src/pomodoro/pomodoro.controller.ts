import { Controller, Get, Query } from '@nestjs/common';
import { PomodoroService } from './pomodoro.service';
import { ApiResponse } from 'src/common/responses/api-response';

@Controller('pomodoro')
export class PomodoroController {
  constructor(private readonly pomodoroService: PomodoroService) {}

  @Get('config')
  getConfig() {
    return new ApiResponse().setData(this.pomodoroService.getConfig()).success('Pomodoro ayarları hazır').build();
  }

  @Get('phases')
  getPhases(@Query('cycles') cycles?: string) {
    const cycleCount = Number.parseInt(cycles ?? '4', 10);
    const normalizedCycles = Number.isFinite(cycleCount) && cycleCount > 0 ? cycleCount : 4;
    return new ApiResponse()
      .setData({ cycles: normalizedCycles, phases: this.pomodoroService.getPhases(normalizedCycles) })
      .success('Pomodoro fazları hazır')
      .build();
  }
}
