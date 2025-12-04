import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MathProblem } from './math-problem.entity';
import { GeminiService } from '../chat/gemini.service';

@Injectable()
export class MathSolverService {
  private readonly logger = new Logger(MathSolverService.name);

  constructor(
    @InjectRepository(MathProblem)
    private repo: Repository<MathProblem>,
    private geminiService: GeminiService,
  ) {}


  async addProblemToKnowledgeBase(question: string, solution: string) {
    const analysis = await this.geminiService.analyzeQuestion(question);
    const embedding = await this.geminiService.getEmbedding(question);

    const problem = this.repo.create({
      questionText: question,
      solutionText: solution,
      topic: analysis.topic,
      tags: analysis.tags,
      embedding: embedding,
    });

    return this.repo.save(problem);
  }

  // 2. Öğrencinin sorduğu soruyu RAG ile çözme
  async solveQuestion(userQuestion: string) {
    // A. Soruyu analiz et ve vektörünü çıkar
    const userEmbedding = await this.geminiService.getEmbedding(userQuestion);

    // B. Veritabanından en benzer soruyu bul (Basit Cosine Similarity)
    // Not: Büyük veride pgvector kullanılmalı. Şimdilik JS ile yapıyoruz.
    const allProblems = await this.repo.find();
    
    let bestMatch: MathProblem | null = null;
    let maxSimilarity = -1;

    for (const problem of allProblems) {
      const similarity = this.cosineSimilarity(userEmbedding, problem.embedding);
      if (similarity > maxSimilarity) {
        maxSimilarity = similarity;
        bestMatch = problem;
      }
    }

    // C. Benzerlik eşiği (Örn: 0.7 altındaysa benzer soru yok demektir)
    let context = "";
    if (bestMatch && maxSimilarity > 0.7) {
      context = `
      REFERANS ÇÖZÜLMÜŞ SORU (Buna bakarak çöz):
      Soru: ${bestMatch.questionText}
      Çözüm: ${bestMatch.solutionText}
      `;
      this.logger.log(`Benzer soru bulundu: ${bestMatch.id} (Benzerlik: ${maxSimilarity})`);
    } else {
      this.logger.log('Yeterince benzer soru bulunamadı, genel bilgiyle çözülüyor.');
    }

    // D. Gemini'ye gönder
    const prompt = `
    Aşağıdaki matematik sorusunu çöz.
    
    ${context}

    YENİ SORU:
    ${userQuestion}
    
    Lütfen adım adım ve açıklayıcı bir şekilde çöz.
    `;

    const response = await this.geminiService.generateResponse(prompt);
    return response.text;
  }

  // Vektör benzerliği hesaplama fonksiyonu
  private cosineSimilarity(vecA: number[], vecB: number[]): number {
    const dotProduct = vecA.reduce((sum, a, i) => sum + a * vecB[i], 0);
    const magnitudeA = Math.sqrt(vecA.reduce((sum, a) => sum + a * a, 0));
    const magnitudeB = Math.sqrt(vecB.reduce((sum, b) => sum + b * b, 0));
    return dotProduct / (magnitudeA * magnitudeB);
  }
}
