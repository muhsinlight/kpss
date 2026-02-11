import { NestFactory } from '@nestjs/core';
import { AppModule } from '../app.module';
import { UsersService } from '../users/user.service';
import { UserDto } from '../users/dto/user.dto';
import { AuthService } from '../auth/auth.service';

async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule);
  const authService = app.get(AuthService);
  const usersService = app.get(UsersService);

  const adminEmail = 'admin@kpss.com';
  const adminPassword = 'Password123.';

  const existingAdmin = await usersService.findByUsername(adminEmail);

  if (existingAdmin) {
    console.log('Admin user already exists.');
  } else {
    console.log('Creating admin user...');
    const adminDto: UserDto = {
      username: adminEmail,
      password: adminPassword,
      fullName: 'System Admin',
      role: 'ADMIN',
    };
    
    await authService.register(adminDto);
    console.log(`Admin created: ${adminEmail}`);
  }

  await app.close();
}

bootstrap();
