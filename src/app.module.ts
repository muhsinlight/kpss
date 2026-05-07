import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AppConfigModule } from './config/app-config.module';
import { DatabaseModule } from './database/database.module';
import { UsersModule } from './users/user.module';
import { AuthModule } from './auth/auth.module';
import { ChatModule } from './chat/chat.module';
import { PomodoroModule } from './pomodoro/pomodoro.module';
import { LessonsModule } from './lessons/lessons.module';
import { OcrModule } from './ocr/ocr.module';
import { StatsModule } from './stats/stats.module';
import { QuizModule } from './quiz/quiz.module';
import { WinstonModule, utilities as nestWinstonModuleUtilities } from 'nest-winston';
import * as winston from 'winston';
import { GamificationModule } from './gamification/gamification.module';
import { TrialExamModule } from './trial-exam/trial-exam.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { AuditModule } from './audit/audit.module';
import { ProfileModule } from './profile/profile.module';
import { MathQuestionsModule } from './math-questions/math-questions.module';
import { FriendsModule } from './friends/friends.module';
import { StudyRoomsModule } from './study-rooms/study-rooms.module';
import { AiSolverModule } from './ai-solver/ai-solver.module';
import { NotesModule } from './notes/notes.module';
import { CommunityModule } from './community/community.module';
import { NewsModule } from './news/news.module';

@Module({
  imports: [
    WinstonModule.forRoot({
      transports: [
        new winston.transports.Console({
          format: winston.format.combine(
            winston.format.timestamp(),
            winston.format.ms(),
            nestWinstonModuleUtilities.format.nestLike('KPSS_App', {
              prettyPrint: true,
              colors: true,
            })
          ),
        }),
      ],
    }),
    AppConfigModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    ChatModule,
    PomodoroModule,
    LessonsModule,
    OcrModule,
    StatsModule,
    QuizModule,
    GamificationModule,
    TrialExamModule,
    AuditModule,
    ProfileModule,
    MathQuestionsModule,
    FriendsModule,
    StudyRoomsModule,
    AiSolverModule,
    NotesModule,
    CommunityModule,
    NewsModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60000,
        limit: 100,
      },
    ]),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
