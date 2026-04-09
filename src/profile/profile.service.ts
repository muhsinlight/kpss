import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserProfile } from './user-profile.entity';
import { UpdateProfileDto } from './dto/update-profile.dto';

@Injectable()
export class ProfileService {
  constructor(
    @InjectRepository(UserProfile)
    private repo: Repository<UserProfile>,
  ) {}

  async getOrCreate(userId: string): Promise<UserProfile> {
    let profile = await this.repo.findOne({ where: { userId } });
    if (!profile) {
      profile = this.repo.create({ userId });
      await this.repo.save(profile);
    }
    return profile;
  }

  async getByUserId(userId: string): Promise<UserProfile | null> {
    return this.repo.findOne({ where: { userId } });
  }

  async update(userId: string, dto: UpdateProfileDto): Promise<UserProfile> {
    let profile = await this.repo.findOne({ where: { userId } });
    if (!profile) {
      profile = this.repo.create({ userId });
    }
    Object.assign(profile, dto);
    return this.repo.save(profile);
  }

  /**
   * Çalışma serisi (streak) günceller.
   * Dışarıdan (quiz, pomodoro tamamlama, vb.) çağrılabilir.
   */
  async recordStudyActivity(userId: string): Promise<void> {
    const profile = await this.getOrCreate(userId);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (profile.lastStudyDate) {
      const last = new Date(profile.lastStudyDate);
      last.setHours(0, 0, 0, 0);
      const diffDays = Math.round((today.getTime() - last.getTime()) / 86400000);

      if (diffDays === 1) {
        profile.studyStreak += 1;
      } else if (diffDays > 1) {
        profile.studyStreak = 1; // seri kırıldı
      }
      // diffDays === 0 → aynı gün, streak değişmez
    } else {
      profile.studyStreak = 1;
    }

    profile.lastStudyDate = today;
    await this.repo.save(profile);
  }

  /**
   * Gemini chat için kişiselleştirilmiş context döndürür.
   */
  async getChatContext(userId: string): Promise<string> {
    const profile = await this.repo.findOne({ where: { userId } });
    if (!profile) return '';

    const parts: string[] = [];
    if (profile.targetExam) parts.push(`Hedef sınav: ${profile.targetExam}`);
    if (profile.targetYear) parts.push(`Hedef yıl: ${profile.targetYear}`);
    if (profile.targetScore) parts.push(`Hedef puan: ${profile.targetScore}`);
    if (profile.targetDepartment) parts.push(`Hedef kadro: ${profile.targetDepartment}`);
    if (profile.preferredDifficulty) parts.push(`Tercih ettiği zorluk: ${profile.preferredDifficulty}`);

    if (parts.length === 0) return '';
    return `[Öğrenci Profili - ${parts.join(' | ')}]`;
  }
}
