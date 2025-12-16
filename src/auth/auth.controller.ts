import { Body, Controller, Post, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { AuthService } from './auth.service';
import { UserDto } from 'src/users/dto/user.dto';
import { successResponse, errorResponse } from 'src/common/utils/response';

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

  @Post('login')
  async login(@Res() res: Response, @Body() body: { username: string; password: string }) {
    try {
      const user = await this.authService.validateUser(body.username, body.password);
      if (!user) {
        return errorResponse(res, 'Kullanıcı adı veya parola hatalı', HttpStatus.UNAUTHORIZED);
      }
      const token = await this.authService.login(user);
      return successResponse(res, token, 'Giriş başarılı');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Giriş başarısız', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
