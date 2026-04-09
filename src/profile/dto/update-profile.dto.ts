import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { Difficulty, TargetExam } from '../user-profile.entity';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(50)
  displayName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  bio?: string;

  @IsOptional()
  @IsEnum(['KPSS_GENEL', 'KPSS_AB', 'KPSS_EGITIM', 'DGS', 'YKS', 'ALES', 'YDS', 'DIGER'])
  targetExam?: TargetExam;

  @IsOptional()
  @IsInt()
  @Min(2024)
  @Max(2035)
  targetYear?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(120)
  targetScore?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  targetDepartment?: string;

  @IsOptional()
  @IsInt()
  @Min(5)
  @Max(480)
  dailyStudyGoal?: number;

  @IsOptional()
  @IsEnum(['EASY', 'MEDIUM', 'HARD'])
  preferredDifficulty?: Difficulty;
}
