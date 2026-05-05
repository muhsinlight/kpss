import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In, LessThan } from 'typeorm';
import { UserTopicPerformance } from './entities/user-topic-performance.entity';
import { Question } from '../trial-exam/model/question.model';
import { MathQuestion } from '../math-questions/entities/math-question.entity';
import { KpssLesson } from '../common/constants/kpss-lessons';

@Injectable()
export class QuizService {
  constructor(
    @InjectRepository(UserTopicPerformance)
    private readonly performanceRepo: Repository<UserTopicPerformance>,
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(MathQuestion)
    private readonly mathQuestionRepo: Repository<MathQuestion>,
  ) {}

  async getAdaptiveQuiz(userId: string): Promise<any[]> {
    const weakTopics = await this.performanceRepo.find({
      where: { userId, performanceScore: LessThan(100) },
      order: { performanceScore: 'ASC' },
      take: 3,
    });

    let questions: any[] = [];
    if (weakTopics.length > 0) {
      for (const topicStat of weakTopics) {
        const topicQuestions = await this.questionRepo
          .createQueryBuilder('q')
          .leftJoinAndSelect('q.options', 'options')
          .where('q.lesson = :lesson', { lesson: topicStat.lesson })
          .andWhere('q.topic = :topic', { topic: topicStat.topic })
          .orderBy('RANDOM()')
          .take(1)
          .getMany();
        
        questions.push(...topicQuestions);
      }
    }

    const remainingCount = 5 - questions.length;
    if (remainingCount > 0) {
      const excludedIds = questions.map(q => q.id).filter(id => id !== undefined);
      
      const randomQuestions = await this.questionRepo
          .createQueryBuilder('q')
          .leftJoinAndSelect('q.options', 'options')
          .where(excludedIds.length > 0 ? 'q.id NOT IN (:...ids)' : '1=1', { ids: excludedIds })
          .orderBy('RANDOM()')
          .take(remainingCount)
          .getMany();
      
      questions.push(...randomQuestions);
    }


    return questions.sort(() => Math.random() - 0.5);
  }

  async submitResult(userId: string, results: { questionId: string; isCorrect: boolean }[]) {
    for (const res of results) {
   
      const q = await this.questionRepo.findOne({ where: { id: res.questionId } });
      if (!q) continue;

      let performance = await this.performanceRepo.findOne({
        where: { userId, lesson: q.lesson, topic: q.topic || 'Genel' },
      });

      if (!performance) {
        performance = this.performanceRepo.create({
          userId,
          lesson: q.lesson,
          topic: q.topic || 'Genel',
          performanceScore: 100,
        });
      }

      if (res.isCorrect) {
        performance.correctCount += 1;
        performance.performanceScore += 5; 
      } else {
        performance.wrongCount += 1;
        performance.performanceScore -= 10; 
      }

      performance.updatedAt = new Date();
      await this.performanceRepo.save(performance);
    }
  }

  async importQuestions(questionsData: any[]) {
    for (const data of questionsData) {
      const q = this.questionRepo.create({
        content: data.content,
        lesson: data.lesson,
        topic: data.topic,
        correctAnswer: data.correctAnswer,
        options: data.options.map((opt: any) => ({
          label: opt.label,
          content: opt.content,
        })),
        isOriginal: true,
      });
      await this.questionRepo.save(q);
    }
  }
}
