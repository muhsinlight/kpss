import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { TrialExam } from './model/trial-exam.model';
import { Question } from './model/question.model';
import { Option } from './model/option.model';
import { ExamResult, QuestionResult } from './interfaces/exam-result.interface';
import { KpssLesson } from '../common/constants/kpss-lessons';

@Injectable()
export class TrialExamService {
  constructor(
    @InjectRepository(TrialExam)
    private readonly trialExamRepository: Repository<TrialExam>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Option)
    private readonly optionRepository: Repository<Option>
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
      relations: ['questions', 'questions.options'],
    });

    if (!exam) {
      throw new NotFoundException(`Trial Exam ${id} not found`);
    }
    return exam;
  }

  async addQuestionToExam(examId: number, questionData: any): Promise<Question> {
    const exam = await this.getExam(examId);

    const { options, ...rest } = questionData;

    const question = this.questionRepository.create({
      content: rest.content,
      correctAnswer: rest.correctAnswer,
      lesson: rest.lesson,
      isOriginal: rest.isOriginal,
      year: rest.year,
      trialExam: exam,
      options: []
    });

    if (options && typeof options === 'object') {
      const optionLabels = ['a', 'b', 'c', 'd', 'e'];
      question.options = optionLabels
        .filter(label => options[label] || options[label.toUpperCase()])
        .map(label => this.optionRepository.create({
          label: label,
          content: options[label] || options[label.toUpperCase()],
          question: question
        }));
    }

    return this.questionRepository.save(question);
  }

  async getQuickExam(limit: number = 20): Promise<any> {
    // First, check if there's an existing exam named "Hızlandırılmış Deneme"
    const existingExam = await this.trialExamRepository.findOne({
      where: { name: 'Hızlandırılmış Deneme' },
      relations: ['questions', 'questions.options'],
    });

    if (existingExam && existingExam.questions.length > 0) {
      return existingExam;
    }

    // Fallback: pick random questions from the pool
    const questions = await this.questionRepository
      .createQueryBuilder('question')
      .leftJoinAndSelect('question.options', 'option')
      .orderBy('RANDOM()')
      .limit(limit)
      .getMany();

    return {
      id: 0,
      name: 'Hızlandırılmış Deneme',
      questions,
    };
  }

  async evaluateExam(examId: number, userAnswers: { [questionId: string]: string }): Promise<ExamResult> {
    // If examId is 0, it's a virtual exam; we might need a different evaluation logic or just pass questions in
    // For now, let's keep it simple as the frontend handles most of the scoring anyway
    // But if we need backend evaluation:
    const exam = examId === 0 ? null : await this.getExam(examId);

    // Virtual exam (examId=0): Puanlama frontend tarafında yapılır.
    // Bu endpoint yalnızca gerçek sınavlar için backend değerlendirmesi sağlar.
    if (!exam) {
      return {
        totalQuestions: Object.keys(userAnswers).length,
        correctCount: 0,
        incorrectCount: 0,
        emptyCount: 0,
        score: 0,
        details: [],
      };
    }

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

  async importExamFromJson(name: string, lesson: KpssLesson, year: string, questionsData: any[]): Promise<TrialExam> {
    const exam = await this.createTrialExam(name);
    
    const questionsToCreate: Question[] = [];

    for (const q of questionsData) {
      const questionNumber = parseInt(q.number);
      
      // Matematik ve Geometri kısımlarını atla (Genel Yetenek için 31-60 arası)
      if (lesson === KpssLesson.GenelYetenek && questionNumber > 30) {
        continue;
      }

      // Soru dersini otomatik belirle (Basit bir mantıkla)
      let questionLesson = lesson;
      if (lesson === KpssLesson.GenelYetenek) {
        if (questionNumber <= 30) questionLesson = KpssLesson.Turkce;
      } else if (lesson === KpssLesson.GenelKultur) {
        if (questionNumber <= 27) questionLesson = KpssLesson.Tarih;
        else if (questionNumber <= 45) questionLesson = KpssLesson.Cografya;
        else if (questionNumber <= 54) questionLesson = KpssLesson.Vatandaslik;
        else questionLesson = KpssLesson.GuncelBilgiler;
      }

       const newQuestion = this.questionRepository.create({
        content: q.text,
        correctAnswer: q.correctAnswer,
        lesson: questionLesson,
        isOriginal: true,
        year: year,
        trialExam: exam,
        options: []
      });

      if (q.options && typeof q.options === 'object') {
        const optionLabels = ['a', 'b', 'c', 'd', 'e'];
        newQuestion.options = optionLabels
          .filter(label => q.options[label] || q.options[label.toUpperCase()])
          .map(label => this.optionRepository.create({
            label: label,
            content: q.options[label] || q.options[label.toUpperCase()],
            question: newQuestion
          }));
      }

      questionsToCreate.push(newQuestion);
    }

    await this.questionRepository.save(questionsToCreate);
    
    // Güncellenmiş exam objesini dön (sorularla birlikte)
    return this.getExam(exam.id);
  }
}

