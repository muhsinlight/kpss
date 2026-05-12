import { Injectable } from '@nestjs/common';
import { User } from '../users/user.entity';
import { GAMIFICATION_CONSTANTS } from './constants/gamification.constants';
@Injectable()
export class XpSystem {
  calculateLevel(user: User): { levelUp: boolean; rewardPoints: number } {
    const requiredXp = user.level * GAMIFICATION_CONSTANTS.XP_BASE_REQUIRED_PER_LEVEL;
    if (user.xp >= requiredXp) {
      user.level += 1;
      user.xp -= requiredXp;
      const reward = GAMIFICATION_CONSTANTS.REWARD_POINTS_PER_LEVEL_UP;
      user.rewardPoints += reward;
      return { levelUp: true, rewardPoints: reward };
    }
    return { levelUp: false, rewardPoints: 0 };
  }
  awardXp(user: User, amount: number) {
    user.xp += amount;
    return this.calculateLevel(user);
  }
}
