import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamResult } from './exam-result.entity';
import { StudyDuration } from './study-duration.entity';
import { User } from '../users/user.entity';

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(ExamResult)
    private repo: Repository<ExamResult>,
    @InjectRepository(StudyDuration)
    private studyRepo: Repository<StudyDuration>,
  ) {}

  async addResult(user: User, lessonName: string, correct: number, incorrect: number, empty: number, topicName?: string) {
    const result = this.repo.create({
      user,
      lessonName,
      correctCount: correct,
      incorrectCount: incorrect,
      emptyCount: empty,
      topicName
    });
    return this.repo.save(result);
  }

  async getUserStats(userId: string) {
    return this.repo
      .createQueryBuilder('result')
      .select('result.lessonName', 'lesson')
      .addSelect('SUM(result.correctCount)', 'totalCorrect')
      .addSelect('SUM(result.incorrectCount)', 'totalIncorrect')
      .addSelect('SUM(result.emptyCount)', 'totalEmpty')
      .where('result.userId = :userId', { userId })
      .groupBy('result.lessonName')
      .getRawMany();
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

    const LIMIT_SECONDS = 12 * 60 * 60; // 12 hours
    const warning = entry.durationSeconds >= LIMIT_SECONDS;

    return {
      date: today,
      totalSeconds: entry.durationSeconds,
      warning,
      message: warning ? 'Bugün çok çalıştın, biraz dinlenmeyi ve sosyalleşmeyi unutma!' : 'Çalışmaya devam!',
    };
  }
}
