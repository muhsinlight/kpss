import { Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Like, Repository } from 'typeorm';
import { GeminiService } from '../chat/gemini.service';
import { KPSS_LESSON_DETAILS, KpssLesson } from '../common/constants/kpss-lessons';
import { KPSS_TOPICS } from '../common/constants/kpss-topics';
import { Question } from '../trial-exam/model/question.model';
import { User } from '../users/user.entity';
import { AudioService } from './audio.service';
import { Lesson } from './entities/lesson.entity';
import { MathTopic } from './entities/math-topic.entity';
import { Topic } from './entities/topic.entity';
@Injectable()
export class LessonsService implements OnModuleInit {
  private readonly logger = new Logger(LessonsService.name);
  constructor(
    @InjectRepository(Lesson)
    private lessonRepository: Repository<Lesson>,
    @InjectRepository(Topic)
    private topicRepository: Repository<Topic>,
    @InjectRepository(MathTopic)
    private mathTopicRepository: Repository<MathTopic>,
    @InjectRepository(Question)
    private questionRepository: Repository<Question>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private geminiService: GeminiService,
    private audioService: AudioService
  ) {}
  async getTopicAudio(topicId: number, userId?: string) {
    let topic: any = await this.topicRepository.findOne({ where: { id: topicId } });
    if (!topic) {
      topic = await this.mathTopicRepository.findOne({ where: { id: topicId } });
    }
    if (!topic) throw new NotFoundException('Konu bulunamadı');

    let isPremium = false;
    if (userId) {
      const user = await this.userRepository.findOne({ where: { id: userId } });
      isPremium = user?.isPremium || false;
    }

    // Check if requested tier's audio already exists
    if (isPremium && topic.premiumAudioUrl) {
      return { audioUrl: topic.premiumAudioUrl, tier: 'premium' };
    }
    
    // If premium is missing but standard exists, or if user is standard
    const existingAudio = topic.standardAudioUrl || topic.audioUrl;
    
    if (isPremium && existingAudio) {
      // Premium user can still use standard audio if premium doesn't exist yet
      return { audioUrl: existingAudio, tier: 'standard' };
    }

    if (!isPremium && existingAudio) {
      return { audioUrl: existingAudio, tier: 'standard' };
    }

    const noteContent = topic.note || topic.definition || topic.summary;
    if (!noteContent) throw new NotFoundException('Seslendirilecek not içeriği bulunamadı');

    const fileName = `topic_${topic.id}_${Date.now()}`;
    const audioUrl = await this.audioService.generateAndUploadAudio(noteContent, fileName, isPremium);

    if (isPremium) {
      topic.premiumAudioUrl = audioUrl;
    } else {
      topic.standardAudioUrl = audioUrl;
      topic.audioUrl = audioUrl; // Sync legacy for now
    }

    if (topic instanceof Topic) {
      await this.topicRepository.save(topic);
    } else {
      await this.mathTopicRepository.save(topic);
    }

    return { audioUrl, tier: isPremium ? 'premium' : 'standard' };
  }

  async getTopicNoteWithAI(topicId: number, forceAi: boolean = false, userId?: string) {
    let topic: any = await this.topicRepository.findOne({
      where: { id: topicId },
      relations: ['lesson'],
    });
    if (!topic) {
      topic = await this.mathTopicRepository.findOne({
        where: { id: topicId },
        relations: ['lesson'],
      });
    }
    if (!topic) {
      throw new NotFoundException('Konu bulunamadı');
    }
    const noteContent = topic.note || topic.definition || topic.summary;
    if (!forceAi && noteContent) {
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
    if (forceAi) {
      return {
        ...topic,
        note: generatedNote,
        isVerified: false,
        aiFeedback: 'AI tarafından size özel oluşturuldu.',
        lastGeneratedAt: new Date(),
        isAiGenerated: true,
      };
    }
    if (topic instanceof Topic) {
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
    } else {
      topic.definition = generatedNote;
      return this.mathTopicRepository.save(topic);
    }
  }
  private async genQuestionForTopic(topicName: string) {
    return this.geminiService.generateQuestion(topicName);
  }
  async findAll() {
    const lessons = await this.lessonRepository.find({
      order: { displayName: 'ASC' },
    });

    // Get topic counts for all lessons in one go
    const topicCountsRaw = await this.topicRepository
      .createQueryBuilder('topic')
      .select('topic.lessonId', 'lessonId')
      .addSelect('COUNT(topic.id)', 'count')
      .groupBy('topic.lessonId')
      .getRawMany();

    const mathTopicCountsRaw = await this.mathTopicRepository
      .createQueryBuilder('mathTopic')
      .select('mathTopic.lessonId', 'lessonId')
      .addSelect('COUNT(mathTopic.id)', 'count')
      .groupBy('mathTopic.lessonId')
      .getRawMany();

    const topicCountsMap = new Map(topicCountsRaw.map(r => [r.lessonId, parseInt(r.count)]));
    const mathTopicCountsMap = new Map(mathTopicCountsRaw.map(r => [r.lessonId, parseInt(r.count)]));

    return lessons.map((lesson) => ({
      id: lesson.id,
      key: lesson.key,
      name: lesson.displayName,
      displayName: lesson.displayName,
      questionCount: lesson.questionCount,
      topicCount: (topicCountsMap.get(lesson.id) || 0) + (mathTopicCountsMap.get(lesson.id) || 0),
    }));
  }
  async findTopicsByLesson(lessonId: number) {
    const lesson = await this.lessonRepository.findOne({ where: { id: lessonId } });
    if (!lesson) throw new NotFoundException('Ders bulunamadı');
    if (lesson.key === KpssLesson.Matematik || lesson.key === KpssLesson.Geometri) {
      return this.mathTopicRepository.find({
        where: { lesson: { id: lessonId } },
        order: { topicOrder: 'ASC' },
      });
    }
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
    const existingMathTopics = await this.mathTopicRepository.find({ relations: ['lesson'] });
    const topicEntities: Topic[] = [];
    const mathTopicEntities: MathTopic[] = [];
    for (const [lessonKey, topics] of Object.entries(KPSS_TOPICS as Record<string, string[]>)) {
      const lesson = allLessons.find(l => l.key === lessonKey);
      if (lesson && topics) {
        const isMathOrGeo = lessonKey === KpssLesson.Matematik || lessonKey === KpssLesson.Geometri;
        for (let i = 0; i < (topics as string[]).length; i++) {
          const name = (topics as string[])[i];
          if (isMathOrGeo) {
            const exists = existingMathTopics.some(t => t.name === name && t.lesson.id === lesson.id);
            if (!exists) {
              mathTopicEntities.push(
                this.mathTopicRepository.create({
                  name,
                  lesson,
                  topicOrder: i + 1,
                })
              );
            }
          } else {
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
    }
    if (topicEntities.length > 0) {
      await this.topicRepository.save(topicEntities);
    }
    if (mathTopicEntities.length > 0) {
      await this.mathTopicRepository.save(mathTopicEntities);
    }
  }

}
