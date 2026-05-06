import { Column, Entity, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { Lesson } from './lesson.entity';
@Entity()
export class MathTopic {
  @PrimaryGeneratedColumn()
  id!: number;
  @Column()
  name!: string;
  @Column({ type: 'int', default: 1 })
  topicOrder!: number;
  @Column({ type: 'text', nullable: true })
  definition?: string;
  @Column({ type: 'json', nullable: true })
  keyPoints?: string[];
  @Column({ type: 'json', nullable: true })
  example?: {
    question: string;
    options: string[];
    explanation: Record<string, string>;
  };
  @Column({ type: 'text', nullable: true })
  summary?: string;
  @Column({ default: false })
  isVerified: boolean = false;
  @Column({ type: 'text', nullable: true })
  audioUrl?: string;

  @Column({ type: 'text', nullable: true })
  standardAudioUrl?: string;

  @Column({ type: 'text', nullable: true })
  premiumAudioUrl?: string;
  @ManyToOne(() => Lesson, lesson => lesson.mathTopics)
  lesson!: Lesson;
}
