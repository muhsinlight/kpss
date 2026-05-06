export interface PomodoroConfig {
  studyMinutes: number;
  breakMinutes: number;
  cycleMinutes: number;
}
export interface PomodoroPhase {
  phase: 'study' | 'break';
  durationMinutes: number;
  order: number;
}
