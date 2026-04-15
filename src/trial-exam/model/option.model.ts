import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Question } from './question.model';

@Entity()
export class Option {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  content!: string;

  @Column()
  label!: string; // a, b, c, d, e

  @ManyToOne(() => Question, (question) => question.options, { onDelete: 'CASCADE' })
  question!: Question;
}
