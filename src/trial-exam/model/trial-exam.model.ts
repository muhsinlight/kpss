import { Entity, PrimaryGeneratedColumn, Column, OneToMany } from 'typeorm';
import { Question } from './question.model';

@Entity()
export class TrialExam {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  name!: string;

  @OneToMany(() => Question, (question) => question.trialExam, { cascade: true })
  questions!: Question[];
}
