import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrialExamService } from './trial-exam.service';
import { ExamEvaluatorService } from './services/exam-evaluator.service';
import { ExamImporterService } from './services/exam-importer.service';
import { TrialExamController } from './trial-exam.controller';
import { QuestionController } from './question.controller';
import { TrialExam } from './model/trial-exam.model';
import { Question } from './model/question.model';
import { Option } from './model/option.model';
import { MathQuestion } from '../math-questions/entities/math-question.entity';
import { StatsModule } from '../stats/stats.module';

@Module({
  imports: [TypeOrmModule.forFeature([TrialExam, Question, Option, MathQuestion]), StatsModule],
  controllers: [TrialExamController, QuestionController],
  providers: [TrialExamService, ExamEvaluatorService, ExamImporterService],
  exports: [TrialExamService, ExamEvaluatorService, ExamImporterService],
})
export class TrialExamModule {}

