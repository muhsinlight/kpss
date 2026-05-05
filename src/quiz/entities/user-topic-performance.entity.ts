import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, Unique } from 'typeorm';
import { User } from '../../users/user.entity';
import { KpssLesson } from '../../common/constants/kpss-lessons';

@Entity('user_topic_performance')
@Unique(['userId', 'lesson', 'topic'])
export class UserTopicPerformance {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  userId!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user!: User;

  @Column({ type: 'enum', enum: KpssLesson })
  lesson!: KpssLesson;

  @Column()
  topic!: string;

  @Column({ default: 0 })
  correctCount!: number;

  @Column({ default: 0 })
  wrongCount!: number;

  @Column({ default: 100 })
  performanceScore!: number;

  @Column({ type: 'timestamp', default: () => 'CURRENT_TIMESTAMP' })
  updatedAt!: Date;
}
