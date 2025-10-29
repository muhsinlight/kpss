import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { UsersService } from 'src/users/user.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { User } from 'src/users/user.entity';
import { UserDto } from 'src/users/dto/user.dto';

@Injectable()
export class AuthService {
  constructor(
    private userService: UsersService,
    private jwtService: JwtService,
    @InjectRepository(User)
    private repo: Repository<User>
  ) {}

  async create(dto: UserDto) {
    const salt = await bcrypt.genSalt(10);
    const hashed = await bcrypt.hash(dto.password, salt);
    const user = this.repo.create({
      ...dto,
      password: hashed,
      role: dto.role ?? 'STUDENT',
    });
    return this.repo.save(user);
  }

  async login(user: any) {
    const payload = { username: user.username, sub: user.id, role: user.role };
    return {
      access_token: this.jwtService.sign(payload),
    };
  }

  async validateUser(username: string, pass: string) {
    const user = await this.userService.findByUsername(username);
    if (!user) return null;

    const match = await bcrypt.compare(pass, user.password);
    if (match) {
      const { password: _password, ...rest } = user as any;
      return rest;
    }
    return null;
  }
}
