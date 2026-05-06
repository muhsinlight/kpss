import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Question } from '../trial-exam/model/question.model';
import { MathQuestion } from '../math-questions/entities/math-question.entity';
import { SmartPracticeSession } from './entities/smart-practice-session.entity';
import { GeminiService } from '../chat/gemini.service';
import { LessThan } from 'typeorm';

@Injectable()
export class AiSolverService {
  constructor(
    @InjectRepository(Question)
    private readonly questionRepo: Repository<Question>,
    @InjectRepository(MathQuestion)
    private readonly mathQuestionRepo: Repository<MathQuestion>,
    @InjectRepository(SmartPracticeSession)
    private readonly sessionRepo: Repository<SmartPracticeSession>,
    private readonly geminiService: GeminiService
  ) {}

  async solveQuestion(questionId: string): Promise<string> {
    const isMath = questionId.startsWith('m_');
    const id = isMath ? questionId.replace('m_', '') : questionId;

    if (isMath) {
      const mathQ = await this.mathQuestionRepo.findOne({ where: { id: parseInt(id) } });
      if (!mathQ) throw new NotFoundException('Math question not found');

      if (mathQ.aiSolution) return mathQ.aiSolution;

      const solution = await this.generateSolution(mathQ.questionText, mathQ.options, mathQ.correctAnswer);
      mathQ.aiSolution = solution;
      await this.mathQuestionRepo.save(mathQ);
      return solution;
    } else {
      const q = await this.questionRepo.findOne({
        where: { id },
        relations: ['options'],
      });
      if (!q) throw new NotFoundException('Question not found');

      if (q.aiSolution) return q.aiSolution;

      const optionsMap: Record<string, string> = {};
      q.options.forEach(opt => {
        optionsMap[opt.label.toUpperCase()] = opt.content;
      });

      const solution = await this.generateSolution(q.content, optionsMap, q.correctAnswer);
      q.aiSolution = solution;
      await this.questionRepo.save(q);
      return solution;
    }
  }

  private async generateSolution(
    content: string,
    options: Record<string, string>,
    correctAnswer?: string
  ): Promise<string> {
    const optionsStr = Object.entries(options)
      .map(([key, val]) => `${key}) ${val}`)
      .join('\n');

    const prompt = `
Aşağıdaki KPSS sorusunu detaylıca çöz ve açıkla. 
Soru: ${content}
Şıklar:
${optionsStr}
${correctAnswer ? `Doğru Cevap: ${correctAnswer}` : ''}

Lütfen çözümü adım adım, anlaşılır bir dille yap. 
Kurallar:
1. Gereksiz giriş yapma, direkt çözüme başla.
2. Matematiksel ifadeler varsa LaTeX formatında yaz.
3. Yanıtı "Çözüm:" başlığı ile başlat.
`;

    const response = await this.geminiService.generateResponse(prompt);
    return response.text;
  }

  async smartPractice(userId: string, image: Buffer, mimeType: string, userMessage?: string): Promise<any> {
    const result = await this.geminiService.generateSimilarQuestions(image, mimeType, userMessage);

    // Save the session
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + 1); // 1 day later

    const session = this.sessionRepo.create({
      userId,
      result,
      expiresAt,
    });

    await this.sessionRepo.save(session);

    // Limit check: Keep only the last 10 sessions for the user
    const userSessions = await this.sessionRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });

    if (userSessions.length > 10) {
      const sessionsToDelete = userSessions.slice(10);
      await this.sessionRepo.remove(sessionsToDelete);
    }

    return result;
  }

  async getSmartPracticeSessions(userId: string): Promise<SmartPracticeSession[]> {
    // Clean up expired sessions first
    await this.sessionRepo.delete({
      userId,
      expiresAt: LessThan(new Date()),
    });

    return this.sessionRepo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}
