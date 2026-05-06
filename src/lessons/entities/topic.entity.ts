import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Lesson } from './lesson.entity';
@Entity()
export class Topic {
  @PrimaryGeneratedColumn()
  id!: number;
  @Column()
  name!: string;
  @Column({ type: 'text', nullable: true })
  note?: string;
  @Column({ default: false })
  isVerified: boolean = false;
  @Column({ type: 'text', nullable: true })
  aiFeedback?: string;
  @Column({ type: 'json', nullable: true })
  practiceQuestion?: {
    question: string;
    options: string[];
    answer: string;
    explanation: string;
  };
  @Column({ type: 'timestamp', nullable: true })
  lastGeneratedAt?: Date;
  @Column({ type: 'text', nullable: true })
  audioUrl?: string;

  @Column({ type: 'text', nullable: true })
  standardAudioUrl?: string;

  @Column({ type: 'text', nullable: true })
  premiumAudioUrl?: string;
  @ManyToOne(() => Lesson, lesson => lesson.topics)
  lesson!: Lesson;
}
