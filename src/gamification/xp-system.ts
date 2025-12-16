import { Injectable } from '@nestjs/common';
import { User } from '../users/user.entity';

@Injectable()   
export class XpSystem {
  
  calculateLevel(user: User): { levelUp: boolean; rewardPoints: number } {
    const requiredXp = user.level * 100;
    
    if (user.xp >= requiredXp) {
      user.level += 1;
      user.xp -= requiredXp;
      user.rewardPoints += 50;
      return { levelUp: true, rewardPoints: 50 };
    }

    return { levelUp: false, rewardPoints: 0 };
  }

  awardXp(user: User, amount: number) {
    user.xp += amount;
    return this.calculateLevel(user);
  }
}
