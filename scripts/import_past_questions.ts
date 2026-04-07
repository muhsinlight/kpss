import { NestFactory } from '@nestjs/core';
import { AppModule } from '../src/app.module';
import { TrialExamService } from '../src/trial-exam/trial-exam.service';
import { KpssLesson } from '../src/common/constants/kpss-lessons';
import * as fs from 'fs';
import * as path from 'path';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const trialExamService = app.get(TrialExamService);

  const files = [
    { name: '2019_questions.json', year: '2019' },
    { name: '2020_questions.json', year: '2020' },
    { name: '2021_questions.json', year: '2021' },
  ];

  for (const fileInfo of files) {
    const filePath = path.join(__dirname, '..', fileInfo.name);
    const answersPath = path.join(__dirname, '..', `${fileInfo.year}_answers.json`);

    if (!fs.existsSync(filePath)) {
      console.log(`File not found: ${filePath}`);
      continue;
    }

    const data = JSON.parse(fs.readFileSync(filePath, 'utf8'));
    let answersData: any = null;

    if (fs.existsSync(answersPath)) {
      answersData = JSON.parse(fs.readFileSync(answersPath, 'utf8'));
      console.log(`Loaded answers for ${fileInfo.year}`);
    } else {
      console.log(`Answers file not found for ${fileInfo.year}: ${answersPath}`);
    }

    const gy: any[] = [];
    const gk: any[] = [];
    let isGK = false;

    for (let i = 0; i < data.length; i++) {
      const q = data[i];
      if (q.number === 1 && i > 0) {
        isGK = true;
      }

      let correctAnswer = null;
      if (answersData) {
        const category = isGK ? 'GENEL KÜLTÜR' : 'GENEL YETENEK';
        correctAnswer = answersData.answers[category]?.[q.number.toString()] || null;
      }

      const mappedQuestion = {
        text: q.question,
        number: q.number,
        options: q.options,
        correctAnswer: correctAnswer,
      };

      if (isGK) {
        gk.push(mappedQuestion);
      } else {
        gy.push(mappedQuestion);
      }
    }

    if (gy.length > 0) {
      await trialExamService.importExamFromJson(
        `${fileInfo.year} KPSS Lisans Genel Yetenek`,
        KpssLesson.GenelYetenek,
        fileInfo.year,
        gy,
      );
      console.log(`Imported ${gy.length} GY questions for ${fileInfo.year}`);
    }

    if (gk.length > 0) {
      await trialExamService.importExamFromJson(
        `${fileInfo.year} KPSS Lisans Genel Kültür`,
        KpssLesson.GenelKultur,
        fileInfo.year,
        gk,
      );
      console.log(`Imported ${gk.length} GK questions for ${fileInfo.year}`);
    }
  }

  await app.close();
}

bootstrap();
