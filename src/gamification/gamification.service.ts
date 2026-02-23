import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { DailyGoal, GoalType } from './daily-goal.entity';
import { IGoalHandler } from './handlers/goal-handler.interface';
import { QuestionGoalHandler } from './handlers/question-goal.handler';
import { StudyGoalHandler } from './handlers/study-goal.handler';
import { XpSystem } from './xp-system';

@Injectable()
export class GamificationService implements OnModuleInit {
  private handlers: Record<string, IGoalHandler> = {};
  private leaderboardCache: any = null;
  private lastCacheUpdate: number = 0;

  constructor(
    @InjectRepository(DailyGoal)
    private goalRepo: Repository<DailyGoal>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private xpSystem: XpSystem,
    private studyHandler: StudyGoalHandler,
    private questionHandler: QuestionGoalHandler,
  ) {}

  onModuleInit() {
    // Strategy Pattern: Register Handlers
    this.handlers[GoalType.STUDY_DURATION] = this.studyHandler;
    this.handlers[GoalType.SOLVE_QUESTION] = this.questionHandler;
  }

  // 1. Level ve XP (Delegated to XpSystem)
  async addXp(user: User, earnedXp: number) {
    const result = this.xpSystem.awardXp(user, earnedXp);
    await this.userRepo.save(user);

    return {
      leveledUp: result.levelUp,
      newLevel: user.level,
      currentXp: user.xp,
      requiredXp: user.level * 100,
      reward: result.rewardPoints,
    };
  }

  async getDailyGoals(user: User) {
    const today = new Date().toISOString().split('T')[0];
    let goals = await this.goalRepo.find({ where: { user: { id: user.id }, date: today } });

    if (goals.length === 0) {
      goals = await this.createDailyGoals(user, today);
    }
    return goals;
  }

  private async createDailyGoals(user: User, date: string): Promise<DailyGoal[]> {
    const goalsData = [
      {
        type: GoalType.STUDY_DURATION,
        description: 'Bugün 30 dakika ders çalış',
        target: 30, // dakika
        xpReward: 50,
        pointReward: 20,
      },
      {
        type: GoalType.SOLVE_QUESTION,
        description: 'Bugün 20 soru çöz',
        target: 20, // adet
        xpReward: 40,
        pointReward: 15,
      },
      {
        type: GoalType.STUDY_DURATION,
        description: 'Bugün 60 dakika odaklan',
        target: 60,
        xpReward: 100,
        pointReward: 50,
      },
    ];

    const createdGoals: DailyGoal[] = [];
    
    for (const g of goalsData) {
      const goal = this.goalRepo.create({
        user,
        date,
        ...g,
      });
      createdGoals.push(await this.goalRepo.save(goal));
    }

    return createdGoals;
  }

  // 4. İlerlemeyi Güncelle (Strategy Pattern applied)
  async updateProgress(user: User, type: GoalType, amount: number) {
    const today = new Date().toISOString().split('T')[0];
    const goals = await this.goalRepo.find({
      where: {
        user: { id: user.id },
        date: today,
        type: type,
        isCompleted: false,
      },
    });

    const handler = this.handlers[type];
    if (!handler) {
      // Handler bulunamadıysa (SOLID: Open/Closed için güvenli) işlem yok
      return [];
    }

    const results = [];

    for (const goal of goals) {
      // Delegate to handler
      const processResult = await handler.handleProgress(goal, user.level, amount);
      
      if (processResult.isCompleted) {
        // Görev tamamlandı, ödülleri ver
        const xpInfo = await this.addXp(user, goal.xpReward);
        user.rewardPoints += goal.pointReward;
        await this.userRepo.save(user);

        results.push({
          goalId: goal.id,
          description: goal.description,
          rewards: {
            xp: goal.xpReward,
            points: goal.pointReward,
            levelInfo: xpInfo
          }
        });
      }

      await this.goalRepo.save(goal);
    }

    return results;
  }

  async getLeaderboard() {
    const CACHE_TTL = 60 * 1000; // 1 dakika cache
    const now = Date.now();

    if (this.leaderboardCache && (now - this.lastCacheUpdate < CACHE_TTL)) {
      return this.leaderboardCache;
    }

    const leaderboard = await this.userRepo.find({
      select: ['id', 'username', 'level', 'xp'],
      order: {
        level: 'DESC',
        xp: 'DESC'
      },
      take: 20
    });

    this.leaderboardCache = leaderboard;
    this.lastCacheUpdate = now;
    
    return leaderboard;
  }
}
