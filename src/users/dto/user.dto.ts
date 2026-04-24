import { IsString, MinLength, IsOptional, Matches } from 'class-validator';
export class UserDto {
  @IsString()
  username!: string;
  @IsString()
  @MinLength(8, { message: 'Şifre en az 8 karakter olmalıdır.' })
  @Matches(/((?=.*\d)|(?=.*\W+))(?![.\n])(?=.*[A-Z])(?=.*[a-z]).*$/, {
    message: 'Şifre en az bir büyük harf, bir küçük harf ve bir rakam veya özel karakter içermelidir.',
  })
  @IsString()
  password!: string;
  @IsString()
  @IsOptional()
  role?: string;
  @IsString()
  @IsOptional()
  childCode?: string;
}