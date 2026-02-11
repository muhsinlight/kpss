import { Injectable } from '@nestjs/common';
import { DailyGoal, GoalType } from '../daily-goal.entity';
import { IGoalHandler } from './goal-handler.interface';

@Injectable()
export class QuestionGoalHandler implements IGoalHandler {
  type = GoalType.SOLVE_QUESTION;

  async handleProgress(goal: DailyGoal, startLevel: number, amount: number): Promise<{ isCompleted: boolean; reward: any }> {
    // Soru çözme görevine özgü logic
    
    goal.current += amount;
    
    if (goal.current >= goal.target) {
      goal.isCompleted = true;
      goal.current = goal.target;
      return {
        isCompleted: true,
        reward: { xp: goal.xpReward, point: goal.pointReward }
      };
    }

    return { isCompleted: false, reward: null };
  }
}
