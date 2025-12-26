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
    const startTime = Date.now();
    
    // Her ikisini de kontrol et, eğer eksik varsa tohumla
    const lessonCount = await this.lessonRepository.count();
    if (lessonCount === 0) {
      await this.seedLessons();
    }

    const topicCount = await this.topicRepository.count();
    if (topicCount === 0) {
      await this.seedTopics();
    }
    
    const duration = Date.now() - startTime;
  }

  async seedLessons() {
    const lessonsMap = new Map<string, Lesson>();

    // 1. Adım: Tüm ders objelerini bellekte oluştur
    for (const [key, details] of Object.entries(KPSS_LESSON_DETAILS)) {
      const lesson = this.lessonRepository.create({
        key: key as KpssLesson,
        displayName: details.displayName,
        questionCount: details.questionCount,
      });
      lessonsMap.set(key, lesson);
    }

    // 2. Adım: Parent-child ilişkilerini bellekte bağla
    for (const [key, details] of Object.entries(KPSS_LESSON_DETAILS)) {
      if (details.partOf) {
        const child = lessonsMap.get(key);
        const parent = lessonsMap.get(details.partOf);
        if (child && parent) {
          child.parent = parent;
        }
      }
    }

    // 3. Adım: Hiyerarşik yapıyı tek seferde kaydet (TypeORM cascading sayesinde)
    // Sadece en üst seviye (parent'ı olmayan) dersleri kaydetmek yeterli olabilir 
    // ama güvenli tarafta kalmak için hepsini kaydediyoruz
    await this.lessonRepository.save(Array.from(lessonsMap.values()));
  }

  async seedTopics() {
    // Tüm dersleri tek seferde getir
    const allLessons = await this.lessonRepository.find();
    if (allLessons.length === 0) return;

    const topicEntities: Topic[] = [];

    for (const [lessonKey, topics] of Object.entries(KPSS_TOPICS)) {
      const lesson = allLessons.find(l => l.key === lessonKey);
      if (lesson && topics) {
        topics.forEach(name => {
          topicEntities.push(this.topicRepository.create({
            name,
            lesson
          }));
        });
      }
    }

    // Tüm konuları tek bir toplu işlemle (bulk insert) kaydet
    if (topicEntities.length > 0) {
      // Chunking (parçalara bölme) büyük verilerde gerekebilir ama KPSS konuları için tek sefer yeterli
      await this.topicRepository.save(topicEntities);
    }
  }
}
