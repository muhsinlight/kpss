import { Controller, Post, Body, Get, Param, ParseIntPipe } from '@nestjs/common';
import { TrialExamService } from './trial-exam.service';
import { CreateTrialExamDto, SubmitExamDto } from './dto/create-trial-exam.dto';
import { TrialExam } from './model/trial-exam.model';
import { ExamResult } from './interfaces/exam-result.interface';

@Controller('trial-exams')
export class TrialExamController {
  constructor(private readonly trialExamService: TrialExamService) {}

  @Post()
  create(@Body() createTrialExamDto: CreateTrialExamDto): Promise<TrialExam> {
    return this.trialExamService.createTrialExam(createTrialExamDto.name);
  }

  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<TrialExam> {
    return this.trialExamService.getExam(id);
  }

  @Post(':id/evaluate')
  evaluate(
    @Param('id', ParseIntPipe) id: number,
    @Body() submitExamDto: SubmitExamDto,
  ): Promise<ExamResult> {
    return this.trialExamService.evaluateExam(id, submitExamDto.answers);
  }
}
