import { IsString, MinLength, IsOptional } from 'class-validator';

export class UserDto {
  @IsString()
  username!: string;

  @IsString()
  @MinLength(6)
  password!: string;

  @IsString()
  fullName!: string;

  @IsOptional()
  role?: 'STUDENT' | 'ADMIN';
}
