import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { GeminiService } from '../chat/gemini.service';
import { KPSS_LESSON_DETAILS, KpssLesson } from '../common/constants/kpss-lessons';
import { KPSS_TOPICS } from '../common/constants/kpss-topics';
import { Question } from '../trial-exam/model/question.model';
import { Lesson } from './entities/lesson.entity';
import { Topic } from './entities/topic.entity';

@Injectable()
export class LessonsService implements OnModuleInit {
  private readonly logger = new Logger(LessonsService.name);

  constructor(
    @InjectRepository(Lesson)
    private lessonRepository: Repository<Lesson>,
    @InjectRepository(Topic)
    private topicRepository: Repository<Topic>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    private geminiService: GeminiService
  ) {}

  async getTopicNoteWithAI(topicId: number) {
    const topic = await this.topicRepository.findOne({
      where: { id: topicId },
      relations: ['lesson'],
    });

    if (!topic) {
      throw new NotFoundException('Konu bulunamadı');
    }

    const cacheExpiryDays = 30;
    const cacheExpiryMs = cacheExpiryDays * 24 * 60 * 60 * 1000;
    const now = new Date();
    if (
      topic.note &&
      topic.isVerified &&
      topic.lastGeneratedAt &&
      now.getTime() - topic.lastGeneratedAt.getTime() < cacheExpiryMs
    ) {
      return topic;
    }

    let generatedNote: string;

    try {
      const relatedQuestions = await this.questionRepository.find({
        select: ['content'],
        where: { content: Like(`%${topic.name}%`) },
        take: 3,
      });

      const questionTexts = relatedQuestions.map(q => q.content);
      generatedNote = await this.geminiService.generateStudyNote(topic.name, questionTexts);
    } catch (error: any) {
      this.logger.error(`Note generation failed for topic "${topic.name}":`, error?.message);
      throw new NotFoundException(`Not üretilemedi: ${error?.message || 'Bilinmeyen hata'}`);
    }

    topic.note = generatedNote;
    topic.lastGeneratedAt = new Date();

    let verification: { isVerified: boolean; feedback?: string } = { isVerified: false };
    try {
      verification = await this.geminiService.verifyNote(topic.name, generatedNote);
    } catch (e: any) {
      this.logger.warn(`Note verification skipped for "${topic.name}": ${e?.message}`);
    }
    topic.isVerified = verification.isVerified;
    topic.aiFeedback = verification.feedback;

    try {
      topic.practiceQuestion = await this.genQuestionForTopic(topic.name);
    } catch (e: any) {
      this.logger.warn(`Practice question skipped for "${topic.name}": ${e?.message}`);
      topic.practiceQuestion = undefined;
    }

    return this.topicRepository.save(topic);
  }

  private async genQuestionForTopic(topicName: string) {
    return this.geminiService.generateQuestion(topicName);
  }

  async findAll() {
    return this.lessonRepository.find({
      order: { displayName: 'ASC' },
    });
  }

  async findTopicsByLesson(lessonId: number) {
    return this.topicRepository.find({
      where: { lesson: { id: lessonId } },
      order: { name: 'ASC' },
    });
  }

  async onModuleInit() {
    await this.seedLessons();
    await this.seedTopics();
  }

  async seedLessons() {
    const lessonsMap = new Map<string, Lesson>();
    const existingLessons = await this.lessonRepository.find();

    for (const [key, details] of Object.entries(KPSS_LESSON_DETAILS)) {
      let lesson = existingLessons.find(l => l.key === key);
      if (!lesson) {
        lesson = this.lessonRepository.create({
          key: key as KpssLesson,
          displayName: details.displayName,
          questionCount: details.questionCount,
        });
      } else {
        lesson.displayName = details.displayName;
        lesson.questionCount = details.questionCount;
      }
      lessonsMap.set(key, lesson);
    }

    for (const [key, details] of Object.entries(KPSS_LESSON_DETAILS)) {
      if (details.partOf) {
        const child = lessonsMap.get(key);
        const parent = lessonsMap.get(details.partOf);
        if (child && parent) {
          child.parent = parent;
        }
      }
    }

    await this.lessonRepository.save(Array.from(lessonsMap.values()));
  }

  async seedTopics() {
    const allLessons = await this.lessonRepository.find();
    if (allLessons.length === 0) return;

    const existingTopics = await this.topicRepository.find({ relations: ['lesson'] });
    const topicEntities: Topic[] = [];

    for (const [lessonKey, topics] of Object.entries(KPSS_TOPICS)) {
      const lesson = allLessons.find(l => l.key === lessonKey);
      if (lesson && topics) {
        for (const name of topics) {
          const exists = existingTopics.some(t => t.name === name && t.lesson.id === lesson.id);
          if (!exists) {
            topicEntities.push(
              this.topicRepository.create({
                name,
                lesson,
              })
            );
          }
        }
      }
    }

    if (topicEntities.length > 0) {
      await this.topicRepository.save(topicEntities);
    }
  }
}
