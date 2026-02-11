import { Controller, Post, Body, Param, ParseIntPipe } from '@nestjs/common';
import { TrialExamService } from './trial-exam.service';
import { CreateQuestionDto } from './dto/create-trial-exam.dto';
import { Question } from './model/question.model';

@Controller('questions')
export class QuestionController {
  constructor(private readonly trialExamService: TrialExamService) {}

  @Post('exam/:examId')
  addToExam(
    @Param('examId', ParseIntPipe) examId: number,
    @Body() createQuestionDto: CreateQuestionDto,
  ): Promise<Question> {
    return this.trialExamService.addQuestionToExam(examId, createQuestionDto);
  }
}
