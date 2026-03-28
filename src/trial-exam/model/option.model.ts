import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
import { Question } from './question.model';

@Entity()
export class Option {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column()
  key!: string; // A, B, C, D, E

  @Column('text')
  value!: string; // The option content

  @ManyToOne(() => Question, (question) => question.options, { onDelete: 'CASCADE' })
  question!: Question;
}
