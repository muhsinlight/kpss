import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { KpssLesson } from '../../common/constants/kpss-lessons';
import { TrialExam } from './trial-exam.model';

@Entity()
export class Question {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  content!: string; // The question text or paragraph

  @Column('json')
  options!: { [key: string]: string }; // e.g., { 'A': 'Option 1', 'B': 'Option 2' }

  @Column({ nullable: true })
  correctAnswer?: string; // e.g., 'A'

  @Column({ type: 'enum', enum: KpssLesson })
  lesson!: KpssLesson;

  @ManyToOne(() => TrialExam, (trialExam) => trialExam.questions, { onDelete: 'CASCADE' })
  trialExam!: TrialExam;
}
