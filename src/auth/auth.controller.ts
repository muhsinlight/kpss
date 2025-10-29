/* eslint-disable prettier/prettier */
import { Body, Controller, Post, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UserDto } from 'src/users/dto/user.dto';
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Body() dto: UserDto) {
    const existingUser = await this.authService.validateUser(dto.username, dto.password);
    if (existingUser) {
      return { message: 'Kullanici zaten mevcut' };
    }

    const user = await this.authService.create(dto);
    const { password: _password, ...rest } = user as any;
    return rest;
  }

  @Post('login')
  async login(@Body() body: { username: string; password: string }) {
    const user = await this.authService.validateUser(body.username, body.password);
    if (!user) throw new UnauthorizedException('Kullanıcı adı veya parola hatalı');
    return this.authService.login(user);
  }
}
