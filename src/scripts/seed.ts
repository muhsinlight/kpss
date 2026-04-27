import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UsersService } from '../users/user.service';
import { AuthService } from '../auth/auth.service';
import { getRepositoryToken } from '@nestjs/typeorm';
import { StudyRoom, RoomCategory } from '../study-rooms/entities/study-room.entity';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { generateNickname } from '../users/nickname.generator';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const authService = app.get(AuthService);
  const usersService = app.get(UsersService);
  const studyRoomRepo = app.get<Repository<StudyRoom>>(getRepositoryToken(StudyRoom));
  const userRepo = app.get<Repository<User>>(getRepositoryToken(User));

  console.log('--- SEEDING PROCESS STARTED ---');

  // 1. Create Admin
  const adminEmail = 'admin@kpss.com';
  const adminPassword = '123';
  let admin = await usersService.findByUsername(adminEmail);
  
  if (!admin) {
    console.log('Creating admin user...');
    await authService.register({
      username: adminEmail,
      password: adminPassword,
    });
    admin = await usersService.findByUsername(adminEmail);
    if (admin) {
        admin.role = 'ADMIN';
        admin.nickname = 'Baş Asistan';
        await userRepo.save(admin);
    }
    console.log(`Admin created: ${adminEmail}`);
  } else {
    console.log('Admin user already exists.');
  }

  // 2. Create Dummy Users for Leaderboard
  console.log('Creating dummy users for leaderboard...');
  const dummyCount = 5;
  for (let i = 1; i <= dummyCount; i++) {
    const email = `user${i}@example.com`;
    let user = await usersService.findByUsername(email);
    if (!user) {
      await authService.register({
        username: email,
        password: 'Password123.',
      });
      user = await usersService.findByUsername(email);
      if (user) {
          user.xp = Math.floor(Math.random() * 5000) + 500;
          user.level = Math.floor(user.xp / 1000) + 1;
          user.nickname = generateNickname();
          await userRepo.save(user);
      }
      console.log(`Dummy user created: ${email} (${user?.nickname})`);
    }
  }

  // 3. Create Sample Study Rooms
  if (admin) {
    console.log('Creating sample study rooms...');
    const rooms = [
      { name: 'Tarih Maratonu', topic: 'Osmanlı Kuruluş Devri', category: RoomCategory.GENEL_KULTUR },
      { name: 'Gece Kuşları Matematik', topic: 'Problemler', category: RoomCategory.GENEL_YETENEK },
      { name: 'Serbest Kürsü', topic: 'Genel Sohbet', category: RoomCategory.SERBEST },
    ];

    for (const roomData of rooms) {
      const exists = await studyRoomRepo.findOne({ where: { name: roomData.name } });
      if (!exists) {
        const room = studyRoomRepo.create({
          ...roomData,
          createdBy: admin,
          currentVideoUrl: roomData.category === RoomCategory.GENEL_KULTUR 
              ? 'https://www.youtube.com/watch?v=Qa8A0qjh27Y' 
              : undefined
        });
        await studyRoomRepo.save(room);
        console.log(`Room created: ${roomData.name}`);
      }
    }
  }

  console.log('--- SEEDING COMPLETED SUCCESSFULLY ---');
  await app.close();
}

bootstrap().catch(err => {
  console.error('Seeding failed:', err);
  process.exit(1);
});