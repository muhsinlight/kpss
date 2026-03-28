import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TrialExamService } from './trial-exam.service';
import { TrialExamController } from './trial-exam.controller';
import { QuestionController } from './question.controller';
import { TrialExam } from './model/trial-exam.model';
import { Question } from './model/question.model';
import { Option } from './model/option.model';

@Module({
  imports: [TypeOrmModule.forFeature([TrialExam, Question, Option])],
  controllers: [TrialExamController, QuestionController],
  providers: [TrialExamService],
  exports: [TrialExamService],
})
export class TrialExamModule {}

