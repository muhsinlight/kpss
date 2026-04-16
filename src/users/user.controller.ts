import { Body, Controller, Post, Get, UseGuards, Req, Res, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { UsersService } from './user.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { AuditService } from '../audit/audit.service';
import { hashPassword, comparePassword } from '../common/utils/hash';
import { successResponse, errorResponse } from '../common/utils/response';
  
@Controller('users')
export class UsersController {
  constructor(
    private usersService: UsersService,
    private auditService: AuditService,
  ) {}

  @UseGuards(JwtAuthGuard)
  @Get('me')
  async getMe(@Req() req: any, @Res() res: Response) {
    try {
      const user = await this.usersService.findById(req.user.sub);
      if (!user) {
        return errorResponse(res, 'Kullanıcı bulunamadı', HttpStatus.NOT_FOUND);
      }
      const { password, refreshToken, ...result } = user;
      return successResponse(res, result, 'Kullanıcı bilgileri getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Kullanıcı bilgileri alınamadı');
    }
  }

  @UseGuards(JwtAuthGuard)
  @Post('change-password')
  async changePassword(@Req() req: any, @Res() res: Response, @Body() body: any) {
    const { oldPassword, newPassword } = body;
    const userId = req.user.sub;

    if (!oldPassword || !newPassword) {
      return errorResponse(res, 'Eski ve yeni şifre gerekli', HttpStatus.BAD_REQUEST);
    }

    try {
      const user: any = await this.usersService.findById(userId);
      if (!user) {
        return errorResponse(res, 'Kullanıcı bulunamadı', HttpStatus.NOT_FOUND);
      }

      const isMatch = await comparePassword(oldPassword, user.password);
      if (!isMatch) {
        return errorResponse(res, 'Eski şifre hatalı', HttpStatus.BAD_REQUEST);
      }

      const hashedNewPassword = await hashPassword(newPassword);
      await this.usersService.updatePassword(userId, hashedNewPassword);

      await this.auditService.logAction('PASSWORD_CHANGE', userId.toString());

      return successResponse(res, null, 'Şifre başarıyla değiştirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Şifre değiştirme başarısız', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
