import {
  Body,
  Controller,
  Get,
  HttpStatus,
  Param,
  Put,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { Response } from 'express';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { successResponse, errorResponse } from '../common/utils/response';
import { ProfileService } from './profile.service';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Controller('profile')
@UseGuards(JwtAuthGuard)
export class ProfileController {
  constructor(private profileService: ProfileService) {}

  /** Kendi profilini getir (yoksa otomatik oluştur) */
  @Get('me')
  async getMyProfile(@Req() req: any, @Res() res: Response) {
    try {
      const profile = await this.profileService.getOrCreate(req.user.sub);
      return successResponse(res, profile, 'Profil getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Profil getirilemedi', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /** Kendi profilini güncelle */
  @Put('me')
  async updateMyProfile(
    @Req() req: any,
    @Res() res: Response,
    @Body() dto: UpdateProfileDto,
  ) {
    try {
      const profile = await this.profileService.update(req.user.sub, dto);
      return successResponse(res, profile, 'Profil güncellendi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Profil güncellenemedi', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  /** Başka bir kullanıcının public profilini getir */
  @Get(':userId')
  async getPublicProfile(@Param('userId') userId: string, @Res() res: Response) {
    try {
      const profile = await this.profileService.getByUserId(userId);
      if (!profile) {
        return errorResponse(res, 'Profil bulunamadı', HttpStatus.NOT_FOUND);
      }

      // Sadece public alanları döndür
      const publicData = {
        displayName: profile.displayName,
        bio: profile.bio,
        targetExam: profile.targetExam,
        targetYear: profile.targetYear,
        studyStreak: profile.studyStreak,
        preferredDifficulty: profile.preferredDifficulty,
      };

      return successResponse(res, publicData, 'Profil getirildi');
    } catch (error: any) {
      return errorResponse(res, error.message || 'Profil getirilemedi', HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
