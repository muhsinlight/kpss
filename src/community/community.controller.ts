import { Controller, Get, Post, Body, UseGuards, Req, Query, Param } from '@nestjs/common';
import { CommunityService } from './community.service';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { PostType } from './entities/post.entity';

@UseGuards(JwtAuthGuard)
@Controller('community')
export class CommunityController {
  constructor(private readonly communityService: CommunityService) {}

  @Post('posts')
  async createPost(
    @Req() req: any,
    @Body('content') content: string,
    @Body('type') type?: PostType,
    @Body('metadata') metadata?: any,
  ) {
    return this.communityService.createPost(req.user, content, type, metadata);
  }

  @Get('feed')
  async getFeed(@Query('limit') limit?: number, @Query('offset') offset?: number) {
    return this.communityService.getFeed(limit, offset);
  }

  @Post('posts/:id/comments')
  async addComment(
    @Req() req: any,
    @Param('id') postId: string,
    @Body('content') content: string,
  ) {
    return this.communityService.addComment(req.user, postId, content);
  }

  @Post('posts/:id/like')
  async likePost(@Param('id') postId: string) {
    return this.communityService.likePost(postId);
  }
}
