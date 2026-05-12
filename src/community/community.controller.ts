import { Controller, Get, Post, Put, Delete, Body, UseGuards, Req, Res, Query, Param, HttpStatus } from '@nestjs/common';
import { Response } from 'express';
import { CommunityService } from './community.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PostType } from './entities/post.entity';
import { successResponse, errorResponse } from '../common/utils/response';

@UseGuards(JwtAuthGuard)
@Controller('community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Post('posts')
  async createPost(
    @Req() req: any,
    @Res() res: Response,
    @Body('content') content: string,
    @Body('type') type?: PostType,
    @Body('metadata') metadata?: any,
  ) {
    try {
      if (!content?.trim()) {
        return errorResponse(res, 'İçerik boş olamaz', HttpStatus.BAD_REQUEST);
      }
      const post = await this.communityService.createPost(req.user.sub, content, type, metadata);
      return successResponse(res, post, 'Post oluşturuldu', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Get('feed')
  async getFeed(
    @Req() req: any,
    @Res() res: Response,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
  ) {
    try {
      const posts = await this.communityService.getFeed(
        limit ? Number(limit) : 20,
        offset ? Number(offset) : 0,
        req.user.sub,
      );
      return successResponse(res, posts, 'Feed yüklendi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Put('posts/:id')
  async editPost(
    @Req() req: any,
    @Res() res: Response,
    @Param('id') postId: string,
    @Body('content') content: string,
  ) {
    try {
      if (!content?.trim()) {
        return errorResponse(res, 'İçerik boş olamaz', HttpStatus.BAD_REQUEST);
      }
      const post = await this.communityService.editPost(postId, req.user.sub, content);
      return successResponse(res, post, 'Post güncellendi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Delete('posts/:id')
  async deletePost(
    @Req() req: any,
    @Res() res: Response,
    @Param('id') postId: string,
  ) {
    try {
      await this.communityService.deletePost(postId, req.user.sub);
      return successResponse(res, null, 'Post silindi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('posts/:id/comments')
  async addComment(
    @Req() req: any,
    @Res() res: Response,
    @Param('id') postId: string,
    @Body('content') content: string,
  ) {
    try {
      if (!content?.trim()) {
        return errorResponse(res, 'Yorum boş olamaz', HttpStatus.BAD_REQUEST);
      }
      const comment = await this.communityService.addComment(req.user.sub, postId, content);
      return successResponse(res, comment, 'Yorum eklendi', HttpStatus.CREATED);
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Put('posts/:postId/comments/:commentId')
  async editComment(
    @Req() req: any,
    @Res() res: Response,
    @Param('commentId') commentId: string,
    @Body('content') content: string,
  ) {
    try {
      if (!content?.trim()) {
        return errorResponse(res, 'Yorum boş olamaz', HttpStatus.BAD_REQUEST);
      }
      const comment = await this.communityService.editComment(commentId, req.user.sub, content);
      return successResponse(res, comment, 'Yorum güncellendi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Delete('posts/:postId/comments/:commentId')
  async deleteComment(
    @Req() req: any,
    @Res() res: Response,
    @Param('commentId') commentId: string,
  ) {
    try {
      await this.communityService.deleteComment(commentId, req.user.sub);
      return successResponse(res, null, 'Yorum silindi');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }

  @Post('posts/:id/like')
  async toggleLike(
    @Req() req: any,
    @Res() res: Response,
    @Param('id') postId: string,
  ) {
    try {
      const result = await this.communityService.toggleLike(postId, req.user.sub);
      return successResponse(res, result, result.isLiked ? 'Beğenildi' : 'Beğeni kaldırıldı');
    } catch (error: any) {
      return errorResponse(res, error.message, error.status || HttpStatus.INTERNAL_SERVER_ERROR);
    }
  }
}
