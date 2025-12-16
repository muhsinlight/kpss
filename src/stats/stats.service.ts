import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ExamResult } from './exam-result.entity';
import { User } from '../users/user.entity';

@Injectable()
export class StatsService {
  constructor(
    @InjectRepository(ExamResult)
    private repo: Repository<ExamResult>,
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
}
