import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { TrialExam } from './model/trial-exam.model';
import { Question } from './model/question.model';
import { Option } from './model/option.model';
import { ExamResult } from './interfaces/exam-result.interface';
import { KpssLesson } from '../common/constants/kpss-lessons';
import { MathQuestion } from '../math-questions/entities/math-question.entity';
import { ExamEvaluatorService } from './services/exam-evaluator.service';
import { ExamImporterService } from './services/exam-importer.service';
import { QuestionMapper } from './utils/question.mapper';
import { StatsService } from '../stats/stats.service';
import { User } from '../users/user.entity';
import { 
  OPTION_LABELS, 
  QUICK_EXAM_NAME, 
  DEFAULT_QUICK_EXAM_LIMIT, 
  MATH_QUESTION_LIMIT, 
  FETCH_MULTIPLIER 
} from './constants/trial-exam.constants';
import { QuestionValidator } from './utils/question-validator';
@Injectable()
export class TrialExamService {
  constructor(
    @InjectRepository(TrialExam)
    private readonly trialExamRepository: Repository<TrialExam>,
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Option)
    private readonly optionRepository: Repository<Option>,
    @InjectRepository(MathQuestion)
    private readonly mathQuestionRepository: Repository<MathQuestion>,
    private readonly evaluatorService: ExamEvaluatorService,
    private readonly importerService: ExamImporterService,
    private readonly statsService: StatsService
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
      options: [],
    });
    const savedQuestion = await this.questionRepository.save(question);
    if (options && typeof options === 'object') {
      const optionLabels = OPTION_LABELS;
      const optionsToCreate = optionLabels
        .filter(label => options[label] || options[label.toUpperCase()])
        .map(label =>
          this.optionRepository.create({
            label: label,
            content: options[label] || options[label.toUpperCase()],
            question: savedQuestion,
          })
        );
      await this.optionRepository.save(optionsToCreate);
    }
    return savedQuestion;
  }
  async getQuickExam(limit: number = DEFAULT_QUICK_EXAM_LIMIT): Promise<any> {
    // Validation logic moved to QuestionValidator utility

    try {
      // Fazla çek, filtreden sonra limit'e düşür
      const randomGeneralResults = await this.questionRepository
        .createQueryBuilder('q')
        .select('q.id')
        .where('q.lesson NOT IN (:...excludeLessons)', {
          excludeLessons: [KpssLesson.Matematik, KpssLesson.Geometri],
        })
        .orderBy('RANDOM()')
        .limit(limit * FETCH_MULTIPLIER)
        .getRawMany();
      const generalIds = randomGeneralResults.map(r => r.q_id);
      let questions: any[] = [];
      if (generalIds.length > 0) {
        questions = await this.questionRepository.find({
          where: { id: In(generalIds) },
          relations: ['options'],
        });
      }
      const mathResults = await this.mathQuestionRepository
        .createQueryBuilder('mq')
        .orderBy('RANDOM()')
        .limit(MATH_QUESTION_LIMIT)
        .getMany();
      if (mathResults?.length > 0) {
        const mappedMath = mathResults.map(mq => QuestionMapper.toViewModel(mq));
        questions = [...questions, ...mappedMath];
      }

      const validQuestions = questions.filter(q => QuestionValidator.isValidQuestion(q));
      // Frontend de kendi filtresini uyguladığı için, limitin biraz fazlasını (örn: limit * FETCH_MULTIPLIER) gönderelim.
      // Böylece frontend her zaman tam "limit" kadar soru bulabilir.
      const shuffled = validQuestions.sort(() => Math.random() - 0.5).slice(0, limit * FETCH_MULTIPLIER);
      return {
        id: 0,
        name: QUICK_EXAM_NAME,
        questions: shuffled,
      };
    } catch (error) {
      console.error('Trial generation error:', error);
      return { id: 0, name: QUICK_EXAM_NAME, questions: [] };
    }
  }
  async evaluateExam(examId: number, userAnswers: { [questionId: string]: string }, user?: User): Promise<ExamResult> {
    let questions: any[] = [];
    if (examId === 0) {
      const allIds = Object.keys(userAnswers);
      const mathIds = allIds.filter(id => id.startsWith('m_')).map(id => parseInt(id.replace('m_', '')));
      const normalIds = allIds.filter(id => !id.startsWith('m_'));
      if (normalIds.length > 0) {
        const normalQuestions = await this.questionRepository.find({
          where: { id: In(normalIds) },
          relations: ['options'],
        });
        questions = [...questions, ...normalQuestions];
      }
      if (mathIds.length > 0) {
        const mathQuestions = await this.mathQuestionRepository.find({
          where: { id: In(mathIds) },
        });
        const mappedMath = mathQuestions.map(mq => QuestionMapper.toViewModel(mq));
        questions = [...questions, ...mappedMath];
      }
    } else {
      const exam = await this.getExam(examId);
      questions = exam.questions || [];
    }
    if (questions.length === 0) {
      return {
        totalQuestions: Object.keys(userAnswers).length,
        correctCount: 0,
        incorrectCount: 0,
        emptyCount: 0,
        score: 0,
        details: [],
      };
    }
    const result = this.evaluatorService.evaluate(questions, userAnswers);
    if (user && result.details.length > 0) {
      for (const detail of result.details) {
        const question = questions.find(q => String(q.id) === String(detail.questionId));
        if (question && question.topic) {
          await this.statsService.updateTopicPerformance(user, question.lesson, question.topic, {
            correct: detail.status === 'CORRECT' ? 1 : 0,
            incorrect: detail.status === 'INCORRECT' ? 1 : 0,
            empty: detail.status === 'EMPTY' ? 1 : 0,
          });
        }
      }
    }
    return result;
  }
  async importExamFromJson(name: string, lesson: KpssLesson, year: string, questionsData: any[]): Promise<TrialExam> {
    const exam = await this.createTrialExam(name);
    await this.importerService.importFromJson(exam, lesson, year, questionsData);
    return this.getExam(exam.id);
  }
}
