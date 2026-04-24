import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MathQuestion } from './entities/math-question.entity'; 
import { MathQuestionsController } from './math-questions.controller';
import { MathQuestionsService } from './math-questions.service';
@Module({
  imports: [TypeOrmModule.forFeature([MathQuestion])],
  providers: [MathQuestionsService],
  controllers: [MathQuestionsController],
  exports: [MathQuestionsService],
})
export class MathQuestionsModule {}