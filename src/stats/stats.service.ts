import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamResult } from './exam-result.entity';
import { User } from '../users/user.entity';
import { StudyDuration } from './study-duration.entity';
import { TopicPerformance } from './topic-performance.entity';
import { KpssLesson } from '../common/constants/kpss-lessons';
import { GamificationService } from '../gamification/gamification.service';
import { GoalType } from '../gamification/daily-goal.entity';
import { GAMIFICATION_CONSTANTS } from '../gamification/constants/gamification.constants';
import { STATS_CONSTANTS } from './constants/stats.constants';
@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(ExamResult)
    private repo: Repository<ExamResult>,
    @InjectRepository(StudyDuration)
    private studyRepo: Repository<StudyDuration>,
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(TopicPerformance)
    private topicRepo: Repository<TopicPerformance>,
    private readonly gamificationService: GamificationService
  ) {}
  async addResult(
    user: User,
    lessonName: string,
    correct: number,
    incorrect: number,
    empty: number,
    topicName?: string
  ) {
    const result = this.repo.create({
      user,
      lessonName,
      correctCount: correct,
      incorrectCount: incorrect,
      emptyCount: empty,
      topicName,
    });
    await this.repo.save(result);
    const earnedXp = correct * GAMIFICATION_CONSTANTS.XP_PER_CORRECT_ANSWER;
    const levelInfo = await this.gamificationService.addXp(user, earnedXp);
    const questUpdates = await this.gamificationService.updateProgress(user, GoalType.SOLVE_QUESTION, correct);
    return {
      ...result,
      gamification: {
        earnedXp,
        ...levelInfo,
        questUpdates,
      },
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
        nextLevelXp: (user?.level || 1) * GAMIFICATION_CONSTANTS.XP_BASE_REQUIRED_PER_LEVEL,
      },
      topicAnalysis: await this.getWeakTopics(userId),
    };
  }
  async updateTopicPerformance(
    user: any,
    lesson: KpssLesson,
    topic: string,
    result: { correct: number; incorrect: number; empty: number }
  ) {
    const userId = user.id || user.userId || user.sub;
    let performance = await this.topicRepo.findOne({
      where: {
        user: { id: userId },
        lessonName: lesson,
        topicName: topic,
      },
    });
    if (!performance) {
      performance = this.topicRepo.create({
        user: { id: userId },
        lessonName: lesson,
        topicName: topic,
        correctCount: 0,
        incorrectCount: 0,
        emptyCount: 0,
      });
    }
    performance.correctCount += result.correct;
    performance.incorrectCount += result.incorrect;
    performance.emptyCount += result.empty;
    const total = performance.correctCount + performance.incorrectCount + performance.emptyCount;
    performance.successRate = total > 0 ? (performance.correctCount / total) * 100 : 0;
    await this.topicRepo.save(performance);
  }
  async getWeakTopics(userId: string) {
    return this.topicRepo.find({
      where: { user: { id: userId } },
      order: { successRate: 'ASC' },
      take: STATS_CONSTANTS.WEAK_TOPICS_LIMIT,
    });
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
    const earnedXp = minutes * GAMIFICATION_CONSTANTS.XP_PER_STUDY_MINUTE;
    const levelInfo = await this.gamificationService.addXp(user, earnedXp);
    const questUpdates = await this.gamificationService.updateProgress(user, GoalType.STUDY_DURATION, minutes);
    const warning = entry.durationSeconds >= STATS_CONSTANTS.MAX_DAILY_STUDY_SECONDS;
    return {
      date: today,
      totalSeconds: entry.durationSeconds,
      warning,
      message: warning ? STATS_CONSTANTS.MESSAGES.STUDY_WARNING : STATS_CONSTANTS.MESSAGES.STUDY_CONTINUE,
      gamification: {
        earnedXp,
        ...levelInfo,
        questUpdates,
      },
    };
  }
}
