import { Controller, Get, Post } from '@nestjs/common';
import { MathQuestionsService } from './math-questions.service';

@Controller('math-questions')
export class MathQuestionsController {
  constructor(private readonly mathQuestionsService: MathQuestionsService) {}

  @Get()
  async getAll() {
    return this.mathQuestionsService.findAll();
  }

  @Post('import')
  async import() {
    return this.mathQuestionsService.importFromFiles();
  }
}
