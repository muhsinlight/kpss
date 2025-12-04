import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Lesson } from './entities/lesson.entity';
import { Topic } from './entities/topic.entity';
import { KPSS_LESSON_DETAILS, KpssLesson } from '../common/constants/kpss-lessons';
import { KPSS_TOPICS } from '../common/constants/kpss-topics';

@Injectable()
export class LessonsService implements OnModuleInit {
  constructor(
    @InjectRepository(Lesson)
    private lessonRepository: Repository<Lesson>,
    @InjectRepository(Topic)
    private topicRepository: Repository<Topic>,
  ) {}

  async onModuleInit() {
    await this.seedLessons();
    await this.seedTopics();
  }

  async seedLessons() {
    const count = await this.lessonRepository.count();
    if (count > 0) return;

    // First pass: Create lessons without parents
    const lessonsMap = new Map<string, Lesson>();

    for (const [key, details] of Object.entries(KPSS_LESSON_DETAILS)) {
      const lesson = this.lessonRepository.create({
        key: key,
        displayName: details.displayName,
        questionCount: details.questionCount,
      });
      lessonsMap.set(key, lesson);
    }

    await this.lessonRepository.save(Array.from(lessonsMap.values()));

    // Reload to get IDs
    const savedLessons = await this.lessonRepository.find();
    const savedLessonsMap = new Map<string, Lesson>();
    savedLessons.forEach(l => savedLessonsMap.set(l.key, l));

    // Second pass: Update parents
    const updates = [];
    for (const [key, details] of Object.entries(KPSS_LESSON_DETAILS)) {
      if (details.partOf) {
        const child = savedLessonsMap.get(key);
        const parent = savedLessonsMap.get(details.partOf);
        if (child && parent) {
          child.parent = parent;
          updates.push(child);
        }
      }
    }

    if (updates.length > 0) {
      await this.lessonRepository.save(updates);
    }
    console.log('Lessons seeded successfully');
  }

  async seedTopics() {
    const count = await this.topicRepository.count();
    if (count > 0) return;

    for (const [lessonKey, topics] of Object.entries(KPSS_TOPICS)) {
      const lesson = await this.lessonRepository.findOne({ where: { key: lessonKey } });
      if (lesson && topics) {
        const topicEntities = topics.map(name => this.topicRepository.create({
          name,
          lesson
        }));
        await this.topicRepository.save(topicEntities);
      }
    }
    console.log('Topics seeded successfully');
  }
}
