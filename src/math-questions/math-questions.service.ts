import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { MathQuestion } from './entities/math-question.entity';
import { cleanMathString } from '../common/utils/string-cleaner.util';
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
    const files = fs.readdirSync(process.cwd())
      .filter(file => file.startsWith('math_') && file.endsWith('.json'));
    let totalImported = 0;
    for (const fileName of files) {
      const filePath = path.join(process.cwd(), fileName);
      if (fs.existsSync(filePath)) {
        this.logger.log(`Importing ${fileName}...`);
        const content = fs.readFileSync(filePath, 'utf8');
        const questions = JSON.parse(content);
        for (const q of questions) {
          const existing = await this.mathQuestionRepository.findOne({
            where: {
              year: q.yil,
              questionNumber: q.no,
            },
          });
          const cleanedOptions: Record<string, string> = {};
          if (q.secenekler) {
              Object.keys(q.secenekler).forEach(key => {
                  cleanedOptions[key] = cleanMathString(q.secenekler[key]);
              });
          }
          const cleanedData = {
            year: q.yil,
            questionNumber: q.no,
            questionText: cleanMathString(q.soru),
            options: cleanedOptions,
            category: cleanMathString(q.kategori),
            correctAnswer: q.correctAnswer,
          };
          if (existing) {
            await this.mathQuestionRepository.update(existing.id, cleanedData);
          } else {
            const newQuestion = this.mathQuestionRepository.create(cleanedData);
            await this.mathQuestionRepository.save(newQuestion);
            totalImported++;
          }
        }
      } else {
        this.logger.warn(`File not found: ${filePath}`);
      }
    }
    return { message: 'Import completed and strings cleaned', totalImported };
  }
}