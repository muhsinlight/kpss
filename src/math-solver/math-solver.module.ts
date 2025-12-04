import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MathSolverController } from './math-solver.controller';
import { MathSolverService } from './math-solver.service';
import { MathProblem } from './math-problem.entity';
import { ChatModule } from '../chat/chat.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([MathProblem]),
    ChatModule, 
  ],
  controllers: [MathSolverController],
  providers: [MathSolverService],
})
export class MathSolverModule {}
