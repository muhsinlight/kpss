import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { KpssLesson } from '../../common/constants/kpss-lessons';
import { TrialExam } from './trial-exam.model';
import { Option } from './option.model';
@Entity()
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id!: string;
  @Column()
  content!: string;
  @OneToMany(() => Option, (option) => option.question, { cascade: true })
  options!: Option[];
  @Column({ nullable: true })
  correctAnswer?: string;
  @Column({ type: 'enum', enum: KpssLesson })
  lesson!: KpssLesson;
  @Column({ nullable: true })
  topic?: string;
  @Column({ default: false })
  isOriginal!: boolean;
  @Column({ nullable: true })
  year?: string;

  @Column({ type: 'text', nullable: true })
  aiSolution?: string;

  @Column({ default: false })
  isValidated!: boolean;

  @Column({ type: 'text', nullable: true })
  validationError?: string | null;

  @ManyToOne(() => TrialExam, trialExam => trialExam.questions, { onDelete: 'CASCADE', nullable: true })
  trialExam?: TrialExam;
}
