import { Controller, Get, Post, Body, UseGuards, Request, Res } from '@nestjs/common';
import { Response } from 'express';
import { ParentingService } from './parenting.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guards';
import { Roles } from '../auth/roles.decorator';
import { successResponse, errorResponse } from '../common/utils/response';

@Controller('parent')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ParentController {
  constructor(private readonly parentingService: ParentingService) {}

  @Post('link-child')
  @Roles('PARENT')
  async linkChild(@Res() res: Response, @Request() req: any, @Body('childCode') childCode: string) {
    try {
      const result = await this.parentingService.linkChild(req.user.id, childCode);
      return successResponse(res, result, 'Öğrenci başarıyla bağlandı.');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Öğrenci bağlanırken hata oluştu.');
    }
  }

  @Get('my-children')
  @Roles('PARENT')
  async getMyChildren(@Res() res: Response, @Request() req: any) {
    try {
      const children = await this.parentingService.getChildren(req.user.id);
      return successResponse(res, children, 'Çocuklarınız getirildi.');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Çocuklar getirilirken hata oluştu.');
    }
  }
}
