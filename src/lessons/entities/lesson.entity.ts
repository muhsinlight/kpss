import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany } from 'typeorm';
import { Topic } from './topic.entity';
import { MathTopic } from './math-topic.entity';

@Entity()
export class Lesson {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column({ unique: true })
  key!: string;

  @Column()
  displayName!: string;

  @Column()
  questionCount!: number;

  @ManyToOne(() => Lesson, lesson => lesson.subLessons, { nullable: true })
  parent!: Lesson;

  @OneToMany(() => Lesson, lesson => lesson.parent)
  subLessons!: Lesson[];

  @OneToMany(() => Topic, topic => topic.lesson)
  topics!: Topic[];

  @OneToMany(() => MathTopic, mathTopic => mathTopic.lesson)
  mathTopics!: MathTopic[];
}
