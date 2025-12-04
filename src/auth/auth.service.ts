import { Injectable } from '@nestjs/common';
import { generateToken } from 'src/common/utils/jwt';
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
    const user = this.repo.create({ ...dto, password: hashed, role: dto.role ?? 'STUDENT' });
    return this.repo.save(user);
  }

  async login(user: any) {
    const payload = { username: user.username, sub: user.id, role: user.role };
    return {
      access_token: generateToken(payload),
    };
  }
  async validateUser(username: string, pass: string): Promise<any> {
    const user = await this.userService.findByUsername(username);
    if (user && (await comparePassword(pass, user.password))) {
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      const { password, ...result } = user;
      return result;
    }
    return null;
  }
}
