import { Column, CreateDateColumn, Entity, ManyToOne, OneToMany, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../../users/user.entity';
import { Comment } from './comment.entity';

export enum PostType {
  TEXT = 'TEXT',
  EXAM_RESULT = 'EXAM_RESULT',
  QUESTION = 'QUESTION',
}

@Entity()
export class Post {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'text' })
  content!: string;

  @Column({ type: 'enum', enum: PostType, default: PostType.TEXT })
  type: PostType = PostType.TEXT;

  @Column({ type: 'json', nullable: true })
  metadata?: any;

  @ManyToOne(() => User)
  author!: User;

  @OneToMany(() => Comment, (comment) => comment.post)
  comments!: Comment[];

  @Column({ default: 0 })
  likesCount: number = 0;

  @Column('simple-array', { nullable: true, default: '' })
  likedBy: string[] = [];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
