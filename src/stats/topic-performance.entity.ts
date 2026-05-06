import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn, ManyToOne } from 'typeorm';
import { KpssLesson } from '../common/constants/kpss-lessons';
import { User } from '../users/user.entity';
@Entity()
export class TopicPerformance {
  @PrimaryGeneratedColumn()
  id!: number;
  @ManyToOne(() => User)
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
