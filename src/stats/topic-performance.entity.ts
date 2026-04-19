import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn, UpdateDateColumn } from 'typeorm';
import { User } from '../users/user.entity';
import { KpssLesson } from '../common/constants/kpss-lessons';

@Entity()
export class TopicPerformance {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, (user) => user.id)
  user!: User;

  @Column({ type: 'enum', enum: KpssLesson })
  lessonName!: KpssLesson;

  @Column()
  topicName!: string;

  @Column({ default: 0 })
  correctCount!: number;

  @Column({ default: 0 })
  incorrectCount!: number;

  @Column({ default: 0 })
  emptyCount!: number;

  @Column({ type: 'float', default: 0 })
  successRate!: number;

  @UpdateDateColumn()
  lastActivity!: Date;

  @CreateDateColumn()
  createdAt!: Date;
}
