import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from '../model/question.model';
import { Option } from '../model/option.model';
import { TrialExam } from '../model/trial-exam.model';
import { KpssLesson } from '../../common/constants/kpss-lessons';
import { QuestionMapper } from '../utils/question.mapper';

@Injectable()
export class ExamImporterService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepository: Repository<Question>,
    @InjectRepository(Option)
    private readonly optionRepository: Repository<Option>
  ) {}

  async importFromJson(
    exam: TrialExam, 
    lesson: KpssLesson, 
    year: string, 
    questionsData: any[]
  ): Promise<void> {
    for (const q of questionsData) {
      const questionNumber = parseInt(q.number);
      
      // Skip math questions if they are already in the specialized table (handled elsewhere)
      if (lesson === KpssLesson.GenelYetenek && questionNumber > 30) {
        continue;
      }

      const questionLesson = QuestionMapper.getLessonByNumber(lesson, questionNumber);

      const newQuestion = this.questionRepository.create({
        content: q.text,
        correctAnswer: q.correctAnswer,
        lesson: questionLesson,
        topic: q.topic || q.category,
        isOriginal: true,
        year: year,
        trialExam: exam,
        options: []
      });

      const savedQuestion = await this.questionRepository.save(newQuestion);

      if (q.options && typeof q.options === 'object') {
        const optionLabels = ['a', 'b', 'c', 'd', 'e'];
        const optionsToCreate = optionLabels
          .filter(label => q.options[label] || q.options[label.toUpperCase()])
          .map(label => this.optionRepository.create({
            label: label,
            content: q.options[label] || q.options[label.toUpperCase()],
            question: savedQuestion
          }));
        
        await this.optionRepository.save(optionsToCreate);
      }
    }
  }
}
