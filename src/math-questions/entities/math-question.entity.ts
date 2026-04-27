import { Entity, PrimaryGeneratedColumn, Column } from 'typeorm';
@Entity('math_questions')
export class MathQuestion {
  @PrimaryGeneratedColumn()
  id!: number;
  @Column({ type: 'int' })
  year!: number;
  @Column({ type: 'int' })
  questionNumber!: number;
  @Column({ type: 'text' })
  questionText!: string;
  @Column({ type: 'json' })
  options!: Record<string, string>;
  @Column({ nullable: true })
  category!: string;
  @Column({ nullable: true })
  correctAnswer!: string;

  @Column({ type: 'text', nullable: true })
  aiSolution?: string;

  @Column({ default: false })
  isValidated!: boolean;

  @Column({ type: 'text', nullable: true })
  validationError?: string | null;
}
