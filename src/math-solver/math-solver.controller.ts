import { Controller, Post, Body, Get } from '@nestjs/common';
import { MathSolverService } from './math-solver.service';

@Controller('math-solver')
export class MathSolverController {
  constructor(private readonly mathSolverService: MathSolverService) {}

  @Post('solve')
  async solve(@Body('question') question: string) {
    return this.mathSolverService.solveQuestion(question);
  }

  @Post('add-example')
  async addExample(@Body() body: { question: string; solution: string }) {
    return this.mathSolverService.addProblemToKnowledgeBase(body.question, body.solution);
  }
}
