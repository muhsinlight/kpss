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
import { MathSolverModule } from './math-solver/math-solver.module';
import { StatsModule } from './stats/stats.module';
@Module({
  imports: [
    AppConfigModule,
    DatabaseModule,
    UsersModule,
    AuthModule,
    ChatModule,
    PomodoroModule,
    LessonsModule,
    OcrModule,
    MathSolverModule,
    StatsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
