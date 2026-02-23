import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrialExam } from './model/trial-exam.model';
import { Question } from './model/question.model';
import { ExamResult, QuestionResult } from './interfaces/exam-result.interface';

@Injectable()
export class TrialExamService {
  constructor(
    @InjectRepository(TrialExam)
    private readonly trialExamRepository: Repository<TrialExam>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>
  ) {}

  async createTrialExam(name: string): Promise<TrialExam> {
    const newExam = this.trialExamRepository.create({ name });
    return this.trialExamRepository.save(newExam);
  }

  async findByName(name: string): Promise<TrialExam | null> {
    return this.trialExamRepository.findOne({ where: { name } });
  }

  async getExam(id: number): Promise<TrialExam> {
    const exam = await this.trialExamRepository.findOne({
      where: { id },
      relations: ['questions'],
    });

    if (!exam) {
      throw new NotFoundException(`Trial Exam ${id} not found`);
    }
    return exam;
  }

  async addQuestionToExam(examId: number, questionData: Partial<Question>): Promise<Question> {
    const exam = await this.getExam(examId);

    // Create new question instance
    const question = this.questionRepository.create({
      ...questionData,
      trialExam: exam,
    });

    return this.questionRepository.save(question);
  }

  async evaluateExam(examId: number, userAnswers: { [questionId: string]: string }): Promise<ExamResult> {
    const exam = await this.getExam(examId);
    let correctCount = 0;
    let incorrectCount = 0;
    let emptyCount = 0;
    const details: QuestionResult[] = [];

    exam.questions.forEach(q => {
      const userAnswer = userAnswers[q.id];
      const correctAnswer = q.correctAnswer || '';
      if (!userAnswer) {
        emptyCount++;
        details.push({ questionId: q.id, status: 'EMPTY', correctAnswer });
      } else if (userAnswer.toUpperCase() === correctAnswer.toUpperCase()) {
        correctCount++;
        details.push({ questionId: q.id, status: 'CORRECT', userAnswer, correctAnswer });
      } else {
        incorrectCount++;
        details.push({ questionId: q.id, status: 'INCORRECT', userAnswer, correctAnswer });
      }
    });

    return {
      totalQuestions: exam.questions.length,
      correctCount,
      incorrectCount,
      emptyCount,
      score: correctCount - incorrectCount / 4,
      details,
    };
  }
}
