import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { generateToken } from '../common/utils/jwt';
import * as jwt from 'jsonwebtoken';
import { UsersService } from '../users/user.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { UserDto } from '../users/dto/user.dto';
import { hashPassword, comparePassword } from '../common/utils/hash';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    private configService: ConfigService,
    @InjectRepository(User)
    private repo: Repository<User>
  ) {}
  async register(dto: UserDto) {
    const hashed = await hashPassword(dto.password);
    const user = this.repo.create({ ...dto, password: hashed, role: 'STUDENT' });
    return this.repo.save(user);
  }

  async login(user: any) {
    const jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    const jwtRefreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const payload = { username: user.username, sub: user.id, role: user.role };
    const access_token = generateToken(payload, jwtSecret, 3600);
    const refresh_token = generateToken(payload, jwtRefreshSecret, 604800);

    await this.repo.update(user.id, { refreshToken: refresh_token });

    return {
      access_token,
      refresh_token,
    };
  }

  async refreshToken(oldRefreshToken: string) {
    const jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    const jwtRefreshSecret = this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    let payload: any;
    try {
      payload = jwt.verify(oldRefreshToken, jwtRefreshSecret);
    } catch (e) {
      throw new InternalServerErrorException('Süresi dolmuş veya geçersiz refresh token');
    }

    const userId = payload.sub;
    const user = await this.repo.findOne({ where: { id: userId } });

    if (!user || user.refreshToken !== oldRefreshToken) {
      throw new InternalServerErrorException('Geçersiz refresh token');
    }

    const newPayload = { username: user.username, sub: user.id, role: user.role };
    const new_access_token = generateToken(newPayload, jwtSecret, 3600);
    const new_refresh_token = generateToken(newPayload, jwtRefreshSecret, 604800);

    await this.repo.update(user.id, { refreshToken: new_refresh_token });

    return {
      access_token: new_access_token,
      refresh_token: new_refresh_token,
    };
  }
  async validateUser(username: string, pass: string): Promise<any> {
    const user = await this.userService.findByUsername(username);
    if (user && (await comparePassword(pass, user.password))) {
      const { password, ...result } = user;
      return result;
    }
    return null;
  }
}
