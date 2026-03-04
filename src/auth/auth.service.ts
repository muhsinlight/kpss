import { Injectable } from '@nestjs/common';
import { generateToken } from 'src/common/utils/jwt';
import * as jwt from 'jsonwebtoken';
import { UsersService } from 'src/users/user.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from 'src/users/user.entity';
import { UserDto } from 'src/users/dto/user.dto';
import { hashPassword, comparePassword } from 'src/common/utils/hash';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    @InjectRepository(User)
    private repo: Repository<User>
  ) {}
  async register(dto: UserDto) {
    const hashed = await hashPassword(dto.password);
    const user = this.repo.create({ ...dto, password: hashed, role: 'STUDENT' });
    return this.repo.save(user);
  }

  async login(user: any) {
    const payload = { username: user.username, sub: user.id, role: user.role };
    const access_token = generateToken(payload, process.env.JWT_SECRET || 'secret', 3600); // 1 hour
    const refresh_token = generateToken(payload, process.env.JWT_REFRESH_SECRET || 'refresh_secret', 604800); // 7 days

    await this.repo.update(user.id, { refreshToken: refresh_token });

    return {
      access_token,
      refresh_token,
    };
  }

  async refreshToken(oldRefreshToken: string) {
    let payload: any;
    try {
      payload = jwt.verify(oldRefreshToken, process.env.JWT_REFRESH_SECRET || 'refresh_secret');
    } catch (e) {
      throw new Error('Süresi dolmuş veya geçersiz refresh token');
    }

    const userId = payload.sub;
    const user = await this.repo.findOne({ where: { id: userId } });

    if (!user || user.refreshToken !== oldRefreshToken) {
      throw new Error('Geçersiz refresh token');
    }

    const newPayload = { username: user.username, sub: user.id, role: user.role };
    const new_access_token = generateToken(newPayload, process.env.JWT_SECRET || 'secret', 3600);
    const new_refresh_token = generateToken(newPayload, process.env.JWT_REFRESH_SECRET || 'refresh_secret', 604800);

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
