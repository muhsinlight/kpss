import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamResult } from './exam-result.entity';
import { User } from '../users/user.entity';
import { StudyDuration } from './study-duration.entity';
import { GamificationService } from 'src/gamification/gamification.service';
import { GoalType } from '../gamification/daily-goal.entity';

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(ExamResult)
    private repo: Repository<ExamResult>,
    @InjectRepository(StudyDuration)
    private studyRepo: Repository<StudyDuration>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    private readonly gamificationService: GamificationService,
  ) {}

  private async checkLevelUp(user: User, earnedXp: number) {
    user.xp += earnedXp;
    let leveledUp = false;
    let reward = 0;

    // Her seviye için gereken XP: Level * 100
    // Örneğin Level 1 -> 2 için 100 XP
    // Level 2 -> 3 için 200 XP
    const requiredXp = user.level * 100;

    if (user.xp >= requiredXp) {
      user.level += 1;
      user.xp -= requiredXp; // XP'yi sıfırlama veya artan kısmı devretme
      user.rewardPoints += 50; // Her level atlamada 50 puan ödül
      leveledUp = true;
      reward = 50;
    }

    await this.userRepo.save(user);

    return {
      leveledUp,
      newLevel: user.level,
      currentXp: user.xp,
      requiredXp: user.level * 100,
      reward,
    };
  }

  async addResult(user: User, lessonName: string, correct: number, incorrect: number, empty: number, topicName?: string) {
    const result = this.repo.create({
      user,
      lessonName,
      correctCount: correct,
      incorrectCount: incorrect,
      emptyCount: empty,
      topicName
    });
    await this.repo.save(result);

    // Gamification: Her doğru cevap 10 XP
    const earnedXp = correct * 10;
    const levelInfo = await this.gamificationService.addXp(user, earnedXp);
    
    // Görev İlerlemesi
    const questUpdates = await this.gamificationService.updateProgress(user, GoalType.SOLVE_QUESTION, correct);

    return {
      ...result,
      gamification: {
        earnedXp,
        ...levelInfo,
        questUpdates
      }
    };
  }

  async getUserStats(userId: string) {
    const stats = await this.repo
      .createQueryBuilder('result')
      .select('result.lessonName', 'lesson')
      .addSelect('SUM(result.correctCount)', 'totalCorrect')
      .addSelect('SUM(result.incorrectCount)', 'totalIncorrect')
      .addSelect('SUM(result.emptyCount)', 'totalEmpty')
      .where('result.userId = :userId', { userId })
      .groupBy('result.lessonName')
      .getRawMany();

    const user = await this.userRepo.findOne({ where: { id: userId } });
    
    return {
      stats,
      userLevel: {
        level: user?.level || 1,
        xp: user?.xp || 0,
        rewardPoints: user?.rewardPoints || 0,
        nextLevelXp: (user?.level || 1) * 100
      }
    };
  }

  async addStudyTime(user: User, seconds: number) {
    const today = new Date().toISOString().split('T')[0];
    let entry = await this.studyRepo.findOne({
      where: {
        user: { id: user.id },
        date: today,
      },
    });

    if (!entry) {
      entry = this.studyRepo.create({
        user,
        date: today,
        durationSeconds: 0,
      });
    }

    entry.durationSeconds += seconds;
    await this.studyRepo.save(entry);

    const minutes = Math.floor(seconds / 60);

    // Gamification: Her 1 dakika çalışma 1 XP
    const earnedXp = minutes; // 1 XP per minute
    const levelInfo = await this.gamificationService.addXp(user, earnedXp);

    // Görev İlerlemesi
    const questUpdates = await this.gamificationService.updateProgress(user, GoalType.STUDY_DURATION, minutes);

    const LIMIT_SECONDS = 12 * 60 * 60; // 12 hours
    const warning = entry.durationSeconds >= LIMIT_SECONDS;

    return {
      date: today,
      totalSeconds: entry.durationSeconds,
      warning,
      message: warning ? 'Bugün çok çalıştın, biraz dinlenmeyi ve sosyalleşmeyi unutma!' : 'Çalışmaya devam!',
      gamification: {
        earnedXp,
        ...levelInfo,
        questUpdates
      }
    };
  }
}
