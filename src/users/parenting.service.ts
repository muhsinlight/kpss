import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './user.entity';
import { StudyDuration } from '../stats/study-duration.entity';
import { ExamResult } from '../stats/exam-result.entity';
import { Between } from 'typeorm';
@Injectable()
export class ParentingService {
  constructor(
    @InjectRepository(User)
    private userRepo: Repository<User>,
    @InjectRepository(StudyDuration)
    private studyRepo: Repository<StudyDuration>,
    @InjectRepository(ExamResult)
    private examRepo: Repository<ExamResult>
  ) {}
  async linkChild(parentId: string, childCode: string) {
    if (!parentId) {
      throw new BadRequestException('Ebeveyn bilgisi geçerli değil.');
    }
    const child = await this.userRepo.findOne({ where: { childCode } });
    if (!child) {
      throw new NotFoundException('Bu koda sahip bir öğrenci bulunamadı.');
    }
    if (child.parentId) {
      throw new BadRequestException('Bu öğrenci zaten başka bir ebeveyne bağlı.');
    }
    child.parentId = parentId;
    return this.userRepo.save(child);
  }
  async getChildren(parentId: string) {
    if (!parentId) {
      return [];
    }
    const children = await this.userRepo.find({ where: { parentId } });
    const childrenData = await Promise.all(
      children.map(async child => {
        const today = new Date().toISOString().split('T')[0];
        const studyToday = await this.studyRepo.findOne({
          where: {
            user: { id: child.id },
            date: today,
          },
        });
        return {
          id: child.id,
          username: child.username,
          level: child.level,
          xp: child.xp,
          studyTimeTodaySeconds: studyToday?.durationSeconds || 0,
          isUsingApp: !!studyToday && studyToday.updatedAt > new Date(Date.now() - 30 * 60 * 1000),
          examCountToday: await this.examRepo.count({
            where: {
              user: { id: child.id },
              date: Between(
                new Date(new Date().setHours(0, 0, 0, 0)),
                new Date(new Date().setHours(23, 59, 59, 999))
              )
            }
          })
        };
      })
    );
    return childrenData;
  }
}
