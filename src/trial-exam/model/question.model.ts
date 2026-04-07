import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { KpssLesson } from '../../common/constants/kpss-lessons';
import { TrialExam } from './trial-exam.model';

@Entity()
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  content!: string;

  @Column({ nullable: true })
  optionA?: string;

  @Column({ nullable: true })
  optionB?: string;

  @Column({ nullable: true })
  optionC?: string;

  @Column({ nullable: true })
  optionD?: string;

  @Column({ nullable: true })
  optionE?: string;

  @Column({ nullable: true })
  correctAnswer?: string;

  @Column({ type: 'enum', enum: KpssLesson })
  lesson!: KpssLesson;

  @Column({ default: false })
  isOriginal!: boolean;

  @Column({ nullable: true })
  year?: string;

  @ManyToOne(() => TrialExam, trialExam => trialExam.questions, { onDelete: 'CASCADE', nullable: true })
  trialExam?: TrialExam;
}
