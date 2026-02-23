import { Entity, PrimaryGeneratedColumn, Column, ManyToOne } from 'typeorm';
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

  @Column({ type: 'timestamp', nullable: true })
  lastGeneratedAt?: Date;

  @ManyToOne(() => Lesson, (lesson) => lesson.topics)
  lesson!: Lesson;
}
