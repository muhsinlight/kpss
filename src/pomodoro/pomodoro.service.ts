import { Injectable } from '@nestjs/common';
import { PomodoroConfig, PomodoroPhase } from './interfaces/pomodoro.interface';
@Injectable()
export class PomodoroService {
  private readonly studyMinutes = 30;
  private readonly breakMinutes = 5;
  getConfig(): PomodoroConfig {
    return {
      studyMinutes: this.studyMinutes,
      breakMinutes: this.breakMinutes,
      cycleMinutes: this.studyMinutes + this.breakMinutes,
    };
  }
  getPhases(cycleCount = 4): PomodoroPhase[] {
    const count = Number.isFinite(cycleCount) && cycleCount > 0 ? cycleCount : 4;
    const phases: PomodoroPhase[] = [];
    for (let i = 0; i < count; i += 1) {
      phases.push({
        phase: 'study',
        durationMinutes: this.studyMinutes,
        order: phases.length + 1,
      });
      if (i !== count - 1) {
        phases.push({
          phase: 'break',
          durationMinutes: this.breakMinutes,
          order: phases.length + 1,
        });
      }
    }
    return phases;
  }
}
