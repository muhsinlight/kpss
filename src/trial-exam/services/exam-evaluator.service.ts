import { Injectable } from '@nestjs/common';
import { ExamResult, QuestionResult } from '../interfaces/exam-result.interface';

@Injectable()
export class ExamEvaluatorService {
  evaluate(questions: any[], userAnswers: { [questionId: string]: string }): ExamResult {
    let correctCount = 0;
    let incorrectCount = 0;
    let emptyCount = 0;
    const details: QuestionResult[] = [];

    questions.forEach(q => {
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
      totalQuestions: questions.length,
      correctCount,
      incorrectCount,
      emptyCount,
      score: correctCount - incorrectCount / 4,
      details,
    };
  }
}
