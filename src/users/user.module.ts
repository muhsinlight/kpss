import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './user.entity';
import { UsersService } from './user.service';
import { StudyDuration } from '../stats/study-duration.entity';
import { ExamResult } from '../stats/exam-result.entity';
import { ParentingService } from './parenting.service';
import { ParentController } from './parent.controller';
import { UsersController } from './user.controller';
@Module({
  imports: [TypeOrmModule.forFeature([User, StudyDuration, ExamResult])],
  providers: [UsersService, ParentingService],
  exports: [UsersService, ParentingService],
  controllers: [UsersController, ParentController],
})
export class UsersModule {}
