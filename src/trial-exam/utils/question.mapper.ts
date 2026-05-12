import { Question } from '../model/question.model';
import { MathQuestion } from '../../math-questions/entities/math-question.entity';
import { KpssLesson } from '../../common/constants/kpss-lessons';
export class QuestionMapper {
  static toViewModel(mq: MathQuestion): any {
    // Kategori Geometri ise lesson'ı GEOMETRI yap
    const lesson = mq.category?.toUpperCase() === 'GEOMETRI' || mq.category?.toLowerCase() === 'geometri'
      ? KpssLesson.Geometri
      : KpssLesson.Matematik;

    return {
      id: `m_${mq.id}`,
      content: mq.questionText,
      options: mq.options,
      correctAnswer: mq.correctAnswer || 'A',
      lesson,
      year: mq.year?.toString() || '',
      topic: mq.category,
      isOriginal: true,
    };
  }
  static getLessonByNumber(lesson: KpssLesson, questionNumber: number): KpssLesson {
    if (lesson === KpssLesson.GenelYetenek) {
      return questionNumber <= 30 ? KpssLesson.Turkce : KpssLesson.Matematik;
    } else if (lesson === KpssLesson.GenelKultur) {
      if (questionNumber <= 27) return KpssLesson.Tarih;
      if (questionNumber <= 45) return KpssLesson.Cografya;
      if (questionNumber <= 54) return KpssLesson.Vatandaslik;
      return KpssLesson.GuncelBilgiler;
    }
    return lesson;
  }
}
