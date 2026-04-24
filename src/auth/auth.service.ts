import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as jwt from 'jsonwebtoken';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { generateToken } from '../common/utils/jwt';
import { hashPassword, comparePassword } from '../common/utils/hash';
import { UsersService } from '../users/user.service';
import { User, UserRole } from '../users/user.entity';
import { UserDto } from '../users/dto/user.dto';
import { generateNickname } from '../users/nickname.generator';
@Injectable()
export class AuthService {
  constructor(
    private readonly userService: UsersService,
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly repo: Repository<User>,
  ) {}
  async register(dto: UserDto) {
    const role = dto.role ?? 'MEMBER';
    const hashedPassword = await hashPassword(dto.password);
    let childCode: string | undefined;
    let parentUser: User | null = null;
    if (role === 'MEMBER') {
      childCode = this.generateChildCode();
    }
    if (role === 'PARENT') {
      if (!dto.childCode) {
        throw new BadRequestException('Child code gerekli');
      }
      parentUser = await this.repo.findOne({
        where: { childCode: dto.childCode },
      });
      if (!parentUser) {
        throw new BadRequestException('Geçersiz child code');
      }
    }
    let nickname: string | undefined;
    if (role === 'MEMBER') {
      let attempts = 0;
      do {
        nickname = generateNickname();
        const existingNick = await this.repo.findOne({ where: { nickname } });
        if (!existingNick) break;
        attempts++;
      } while (attempts < 20);
      if (attempts >= 20) {
        const uniqueSuffix = Math.random().toString(36).substring(2, 8) + Date.now().toString(36).substring(4);
        nickname = `Kullanıcı_${uniqueSuffix}`;
      }
    }
    const user = this.repo.create({
      ...dto,
      password: hashedPassword,
      role: role as UserRole,
      childCode,
      nickname,
    });
    const savedUser = await this.repo.save(user);
    if (role === 'PARENT' && parentUser) {
      parentUser.parentId = savedUser.id;
      await this.repo.save(parentUser);
    }
    return savedUser;
  }
  async login(user: any) {
    const tokens = this.generateTokens(user);
    await this.repo.update(user.id, {
      refreshToken: tokens.refresh_token,
    });
    return tokens;
  }
  async refreshToken(oldRefreshToken: string) {
    const payload = this.verifyRefreshToken(oldRefreshToken);
    const user = await this.repo.findOne({
      where: { id: payload.sub },
    });
    if (!user || user.refreshToken !== oldRefreshToken) {
      throw new UnauthorizedException('Geçersiz refresh token');
    }
    const tokens = this.generateTokens(user);
    await this.repo.update(user.id, {
      refreshToken: tokens.refresh_token,
    });
    return tokens;
  }
  async validateUser(username: string, pass: string) {
    const user = await this.userService.findByUsername(username);
    if (!user) return null;
    const isMatch = await comparePassword(pass, user.password);
    if (!isMatch) return null;
    const { password, ...result } = user;
    return result;
  }
  private generateTokens(user: any) {
    const jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET');
    const jwtRefreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    const payload = {
      username: user.username,
      sub: user.id,
      role: user.role,
    };
    return {
      access_token: generateToken(payload, jwtSecret, 3600),
      refresh_token: generateToken(payload, jwtRefreshSecret, 604800),
    };
  }
  private verifyRefreshToken(token: string) {
    const jwtRefreshSecret =
      this.configService.getOrThrow<string>('JWT_REFRESH_SECRET');
    try {
      return jwt.verify(token, jwtRefreshSecret) as any;
    } catch {
      throw new UnauthorizedException(
        'Süresi dolmuş veya geçersiz refresh token',
      );
    }
  }
  private generateChildCode(): string {
    return Math.random().toString(36).substring(2, 10).toUpperCase();
  }
}