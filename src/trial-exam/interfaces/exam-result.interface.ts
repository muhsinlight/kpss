export interface ExamResult {
  totalQuestions: number;
  correctCount: number;
  incorrectCount: number;
  emptyCount: number;
  score: number;
  details: QuestionResult[];
}

export interface QuestionResult {
  questionId: string;
  status: 'CORRECT' | 'INCORRECT' | 'EMPTY';
  userAnswer?: string;
  correctAnswer: string;
}
