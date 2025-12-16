import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne } from 'typeorm';
import { User } from '../users/user.entity';

@Entity()
export class ExamResult {
  @PrimaryGeneratedColumn()
  id!: number;

  @ManyToOne(() => User, (user) => user.id)
  user!: User;

  @Column()
  lessonName!: string; 
  @Column({ nullable: true })
  topicName?: string; 

  @Column('int')
  correctCount!: number;

  @Column('int')
  incorrectCount!: number;

  @Column('int')
  emptyCount!: number;

  @CreateDateColumn()
  date!: Date;
}
