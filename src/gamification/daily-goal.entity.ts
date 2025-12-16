import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, CreateDateColumn } from 'typeorm';
import { User } from '../users/user.entity';

export enum GoalType {
  STUDY_DURATION = 'STUDY_DURATION', // Dakika cinsinden
  SOLVE_QUESTION = 'SOLVE_QUESTION', // Adet cinsinden
}

@Entity()
export class DailyGoal {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, (user) => user.id)
  user!: User;

  @Column({ type: 'date' })
  date!: string; // YYYY-MM-DD

  @Column({ type: 'varchar' })
  type!: GoalType;

  @Column()
  description!: string;

  @Column({ default: 0 })
  target!: number;

  @Column({ default: 0 })
  current!: number;

  @Column({ default: false })
  isCompleted: boolean = false;

  @Column()
  xpReward!: number;

  @Column()
  pointReward!: number;

  @CreateDateColumn()
  createdAt!: Date;
}
