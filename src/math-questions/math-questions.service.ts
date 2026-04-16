import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MathQuestion } from './entities/math-question.entity';
import * as fs from 'fs';
import * as path from 'path';

@Injectable()
export class MathQuestionsService {
  private readonly logger = new Logger(MathQuestionsService.name);

  constructor(
    @InjectRepository(MathQuestion)
    private readonly mathQuestionRepository: Repository<MathQuestion>,
  ) {}

  async findAll() {
    return this.mathQuestionRepository.find({
      order: { year: 'DESC', questionNumber: 'ASC' },
    });
  }

  async importFromFiles() {
    const files = [
      'math_2019.json',
      'math_2020.json',
      'math_2021.json',
      'math_2023.json',
      'math_2024.json',
    ];

    let totalImported = 0;

    for (const fileName of files) {
      const filePath = path.join(process.cwd(), fileName);
      if (fs.existsSync(filePath)) {
        this.logger.log(`Importing ${fileName}...`);
        const content = fs.readFileSync(filePath, 'utf8');
        const questions = JSON.parse(content);

        for (const q of questions) {
          // Check if already exists to avoid duplicates
          const existing = await this.mathQuestionRepository.findOne({
            where: {
              year: q.yil,
              questionNumber: q.no,
            },
          });

          if (!existing) {
            const newQuestion = this.mathQuestionRepository.create({
              year: q.yil,
              questionNumber: q.no,
              questionText: q.soru,
              options: q.secenekler,
              category: q.kategori,
            });
            await this.mathQuestionRepository.save(newQuestion);
            totalImported++;
          }
        }
      } else {
        this.logger.warn(`File not found: ${filePath}`);
      }
    }

    return { message: 'Import completed', totalImported };
  }
}
