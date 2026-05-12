import { Controller, Post, Body, Get, Param, ParseIntPipe, UseGuards, Req } from '@nestjs/common';
import { TrialExamService } from './trial-exam.service';
import { AuditService } from '../audit/audit.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { CreateTrialExamDto, SubmitExamDto, ImportJsonExamDto } from './dto/create-trial-exam.dto';
import { TrialExam } from './model/trial-exam.model';
import { ExamResult } from './interfaces/exam-result.interface';
import { AuditAction } from '../audit/enums/audit-action.enum';
@Controller('trial-exams')
export class TrialExamController {
  constructor(
    private readonly trialExamService: TrialExamService,
    private readonly auditService: AuditService
  ) {}
  @Post()
  create(@Body() createTrialExamDto: CreateTrialExamDto): Promise<TrialExam> {
    return this.trialExamService.createTrialExam(createTrialExamDto.name);
  }
  @Get('quick')
  getQuick(): Promise<any> {
    return this.trialExamService.getQuickExam();
  }
  @Get(':id')
  get(@Param('id', ParseIntPipe) id: number): Promise<TrialExam> {
    return this.trialExamService.getExam(id);
  }
  @UseGuards(JwtAuthGuard)
  @Post(':id/evaluate')
  async evaluate(
    @Param('id', ParseIntPipe) id: number,
    @Body() submitExamDto: SubmitExamDto,
    @Req() req: any
  ): Promise<ExamResult> {
    const result = await this.trialExamService.evaluateExam(id, submitExamDto.answers, req.user);
    await this.auditService.logAction(AuditAction.EXAM_SUBMISSION, req.user?.sub?.toString(), {
      examId: id,
      score: result.score,
      correctCount: result.correctCount,
      incorrectCount: result.incorrectCount,
    });
    return result;
  }
  @UseGuards(JwtAuthGuard)
  @Post('import-from-json')
  async importFromJson(@Body() importDto: ImportJsonExamDto, @Req() req: any): Promise<TrialExam> {
    const exam = await this.trialExamService.importExamFromJson(
      importDto.name,
      importDto.lesson,
      importDto.year || '',
      importDto.questions
    );
    await this.auditService.logAction(AuditAction.EXAM_IMPORT, req.user?.sub?.toString(), {
      examId: exam.id,
      name: exam.name,
      lesson: importDto.lesson,
      questionCount: exam.questions.length,
    });
    return exam;
  }
}
