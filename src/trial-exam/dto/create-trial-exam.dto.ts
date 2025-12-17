import { IsNotEmpty, IsString, IsEnum, IsNumber, IsOptional } from 'class-validator';
import { KpssLesson } from '../../common/constants/kpss-lessons';

export class CreateTrialExamDto {
  @IsString()
  @IsNotEmpty()
  name!: string;
}

export class CreateQuestionDto {
  @IsString()
  @IsNotEmpty()
  content!: string;

  @IsNotEmpty()
  options!: { [key: string]: string };

  @IsString()
  @IsNotEmpty()
  correctAnswer!: string;

  @IsEnum(KpssLesson)
  lesson!: KpssLesson;
}

export class SubmitExamDto {
  @IsNotEmpty()
  answers!: { [key: string]: string };
}
