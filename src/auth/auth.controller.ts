import { Body, Controller, Post, Res, HttpStatus, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { UserDto } from '../users/dto/user.dto';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}

  @Post('register')
  async register(@Res() res: Response, @Body() dto: UserDto) {
    try {
      const user = await this.authService.register(dto);
      const { password: _password, ...rest } = user as any;
      return successResponse(res, rest, 'Kayıt başarılı');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Kayıt başarısız', HttpStatus.BAD_REQUEST);
    }
  }

  @UseGuards(ThrottlerGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @Post('login')
  async login(@Res() res: Response, @Body() body: { username: string; password: string }) {
    try {
      const user = await this.authService.validateUser(body.username, body.password);
      if (!user) {
        return errorResponse(res, 'Kullanıcı adı veya parola hatalı', HttpStatus.UNAUTHORIZED);
      }
      const result = await this.authService.login(user);
      return successResponse(res, { ...result, user }, 'Giriş başarılı');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Giriş başarısız', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('refresh')
  async refresh(@Res() res: Response, @Body('refresh_token') refreshToken: string) {
    if (!refreshToken) {
      return errorResponse(res, 'Refresh token gerekli', HttpStatus.BAD_REQUEST);
    }

    try {
      const tokens = await this.authService.refreshToken(refreshToken);
      return successResponse(res, tokens, 'Token yenilendi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Token yenilenemedi', HttpStatus.UNAUTHORIZED);
    }
  }
}
