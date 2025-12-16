import { DailyGoal, GoalType } from '../daily-goal.entity';
import { User } from '../../users/user.entity';

export interface IGoalHandler {
  type: GoalType;
  handleProgress(goal: DailyGoal, startLevel: number, amount: number): Promise<{ isCompleted: boolean; reward: any }>;
}
