import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity()
export class MathProblem {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column('text')
  questionText!: string;

  @Column('text')
  solutionText!: string;

  @Column()
  topic!: string;

  @Column('simple-array')
  tags!: string[];

  @Column('simple-json')
  embedding!: number[];

  @CreateDateColumn()
  createdAt!: Date;
}
