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
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async createPost(userId: string, content: string, type: PostType = PostType.TEXT, metadata?: any) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı');

    const post = this.postRepository.create({
      author: user,
      content,
      type,
      metadata,
    });
    const saved = await this.postRepository.save(post);

    return this.formatPost(saved, userId);
  }

  async getFeed(limit: number = 20, offset: number = 0, currentUserId?: string) {
    const posts = await this.postRepository.find({
      relations: ['author', 'comments', 'comments.author'],
      order: { createdAt: 'DESC' },
      take: limit,
      skip: offset,
    });

    return posts.map(post => this.formatPost(post, currentUserId));
  }

  async addComment(userId: string, postId: string, content: string) {
    const user = await this.userRepository.findOne({ where: { id: userId } });
    if (!user) throw new NotFoundException('Kullanıcı bulunamadı');

    const post = await this.postRepository.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post bulunamadı');

    const comment = this.commentRepository.create({
      author: user,
      post,
      content,
    });
    const saved = await this.commentRepository.save(comment);

    return {
      id: saved.id,
      content: saved.content,
      createdAt: saved.createdAt,
      author: {
        id: user.id,
        nickname: user.nickname || user.username,
      },
    };
  }

  async toggleLike(postId: string, userId: string) {
    const post = await this.postRepository.findOne({ where: { id: postId } });
    if (!post) throw new NotFoundException('Post bulunamadı');

    const likedBy = post.likedBy || [];
    const index = likedBy.indexOf(userId);

    if (index === -1) {
      // Like
      likedBy.push(userId);
      post.likesCount = likedBy.length;
      post.likedBy = likedBy;
    } else {
      // Unlike
      likedBy.splice(index, 1);
      post.likesCount = likedBy.length;
      post.likedBy = likedBy;
    }

    await this.postRepository.save(post);

    return {
      likesCount: post.likesCount,
      isLiked: index === -1, // was not liked, now liked
    };
  }

  async deletePost(postId: string, userId: string) {
    const post = await this.postRepository.findOne({ where: { id: postId }, relations: ['author'] });
    if (!post) throw new NotFoundException('Post bulunamadı');
    if (post.author.id !== userId) throw new Error('Bu postu silme yetkiniz yok');
    await this.postRepository.remove(post);
  }

  async editPost(postId: string, userId: string, content: string) {
    const post = await this.postRepository.findOne({ where: { id: postId }, relations: ['author', 'comments', 'comments.author'] });
    if (!post) throw new NotFoundException('Post bulunamadı');
    if (post.author.id !== userId) throw new Error('Bu postu düzenleme yetkiniz yok');
    post.content = content;
    const saved = await this.postRepository.save(post);
    return this.formatPost(saved, userId);
  }

  async deleteComment(commentId: string, userId: string) {
    const comment = await this.commentRepository.findOne({ where: { id: commentId }, relations: ['author'] });
    if (!comment) throw new NotFoundException('Yorum bulunamadı');
    if (comment.author.id !== userId) throw new Error('Bu yorumu silme yetkiniz yok');
    await this.commentRepository.remove(comment);
  }

  async editComment(commentId: string, userId: string, content: string) {
    const comment = await this.commentRepository.findOne({ where: { id: commentId }, relations: ['author'] });
    if (!comment) throw new NotFoundException('Yorum bulunamadı');
    if (comment.author.id !== userId) throw new Error('Bu yorumu düzenleme yetkiniz yok');
    comment.content = content;
    const saved = await this.commentRepository.save(comment);
    return {
      id: saved.id,
      content: saved.content,
      createdAt: saved.createdAt,
      author: {
        id: saved.author.id,
        nickname: saved.author.nickname || saved.author.username,
      },
    };
  }

  private formatPost(post: Post, currentUserId?: string) {
    const likedBy = post.likedBy || [];
    return {
      id: post.id,
      content: post.content,
      type: post.type,
      metadata: post.metadata,
      likesCount: post.likesCount,
      isLiked: currentUserId ? likedBy.includes(currentUserId) : false,
      commentsCount: post.comments?.length || 0,
      comments: (post.comments || []).map(c => ({
        id: c.id,
        content: c.content,
        createdAt: c.createdAt,
        author: {
          id: c.author?.id,
          nickname: c.author?.nickname || c.author?.username || 'Anonim',
        },
      })),
      author: {
        id: post.author?.id,
        nickname: post.author?.nickname || post.author?.username || 'Anonim',
      },
      createdAt: post.createdAt,
    };
  }
}
