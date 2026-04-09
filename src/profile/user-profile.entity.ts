import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { User } from '../users/user.entity';

export type TargetExam =
  | 'KPSS_GENEL'
  | 'KPSS_AB'
  | 'KPSS_EGITIM'
  | 'DGS'
  | 'YKS'
  | 'ALES'
  | 'YDS'
  | 'DIGER';

export type Difficulty = 'EASY' | 'MEDIUM' | 'HARD';

@Entity('user_profile')
export class UserProfile {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @OneToOne(() => User, { onDelete: 'CASCADE' })
  @JoinColumn()
  user!: User;

  @Column()
  userId!: string;

  @Column({ nullable: true })
  displayName?: string;

  @Column({ nullable: true, length: 200 })
  bio?: string;

  @Column({ type: 'varchar', nullable: true })
  targetExam?: TargetExam;

  @Column({ nullable: true })
  targetYear?: number;

  @Column({ nullable: true })
  targetScore?: number;

  @Column({ nullable: true })
  targetDepartment?: string;

  @Column({ default: 30 })
  dailyStudyGoal: number = 30;

  @Column({ type: 'varchar', default: 'MEDIUM' })
  preferredDifficulty: Difficulty = 'MEDIUM';

  @Column({ default: 0 })
  studyStreak: number = 0;

  @Column({ nullable: true, type: 'date' })
  lastStudyDate?: Date;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
