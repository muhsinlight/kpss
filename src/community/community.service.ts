import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Post, PostType } from './entities/post.entity';
import { Comment } from './entities/comment.entity';
import { User } from '../users/user.entity';

@Injectable()
export class CommunityService {
  constructor(
    @InjectRepository(Post)
    private readonly postRepository: Repository<Post>,
    @InjectRepository(Comment)
    private readonly commentRepository: Repository<Comment>,
  ) {}

  async createPost(user: User, content: string, type: PostType = PostType.TEXT, metadata?: any) {
    const post = this.postRepository.create({
      author: user,
      content,
      type,
      metadata,
    });
    return this.postRepository.save(post);
  }

  async getFeed(limit: number = 20, offset: number = 0) {
    return this.postRepository.find({
      relations: ['author', 'comments', 'comments.author'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });
  }

  async addComment(user: User, postId: string, content: string) {
    const post = await this.postRepository.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post bulunamadı');

    const comment = this.commentRepository.create({
      author: user,
      post,
      content,
    });
    return this.commentRepository.save(comment);
  }

  async likePost(postId: string) {
    const post = await this.postRepository.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post bulunamadı');

    post.likesCount += 1;
    return this.postRepository.save(post);
  }
}
