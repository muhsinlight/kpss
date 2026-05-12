import { Body, Controller, Post, Res, HttpStatus, UseGuards } from '@nestjs/common';
import { Response } from 'express';
import { ThrottlerGuard, Throttle } from '@nestjs/throttler';
import { AuthService } from './auth.service';
import { UserDto } from '../users/dto/user.dto';
import { successResponse, errorResponse } from '../common/utils/response';
import { RESPONSE_MESSAGES } from '../common/constants/response-messages';
import { AUTH_CONSTANTS } from './constants/auth.constants';
@Controller('auth')
export class AuthController {
  constructor(private authService: AuthService) {}
  @Post('register')
  async register(@Res() res: Response, @Body() dto: UserDto) {
    try {
      const user = await this.authService.register(dto);
      const { password: _password, refreshToken: _r, ...rest } = user as any;
      return successResponse(res, rest, RESPONSE_MESSAGES.AUTH.REGISTER_SUCCESS);
    } catch (error: any) {
      return errorResponse(res, error.message || RESPONSE_MESSAGES.AUTH.REGISTER_FAILED, HttpStatus.BAD_REQUEST);
    }
  }
  @UseGuards(ThrottlerGuard)
  @Throttle({ default: AUTH_CONSTANTS.THROTTLE })
  @Post('login')
  async login(@Res() res: Response, @Body() body: { username: string; password: string }) {
    try {
      const user = await this.authService.validateUser(body.username, body.password);
      if (!user) {
        return errorResponse(res, RESPONSE_MESSAGES.AUTH.LOGIN_FAILED_CREDENTIALS, HttpStatus.UNAUTHORIZED);
      }
      const result = await this.authService.login(user);
      // Hassas bilgileri frontend'e gönderme
      const { password: _p, refreshToken: _r, ...safeUser } = user as any;
      return successResponse(res, { ...result, user: safeUser }, RESPONSE_MESSAGES.AUTH.LOGIN_SUCCESS);
    } catch (error: any) {
      return errorResponse(res, error.message || RESPONSE_MESSAGES.AUTH.LOGIN_FAILED, HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
  @Post('refresh')
  async refresh(@Res() res: Response, @Body('refresh_token') refreshToken: string) {
    if (!refreshToken) {
      return errorResponse(res, RESPONSE_MESSAGES.AUTH.REFRESH_TOKEN_REQUIRED, HttpStatus.BAD_REQUEST);
    }
    try {
      const tokens = await this.authService.refreshToken(refreshToken);
      return successResponse(res, tokens, RESPONSE_MESSAGES.AUTH.TOKEN_REFRESH_SUCCESS);
    } catch (error: any) {
      return errorResponse(res, error.message || RESPONSE_MESSAGES.AUTH.TOKEN_REFRESH_FAILED, HttpStatus.UNAUTHORIZED);
    }
  }
}
