import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { User } from './user.entity';
import { Repository } from 'typeorm';
@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private repo: Repository<User>) {}
  findByUsername(username: string) {
    return this.repo.findOne({ where: { username } });
  }
  findById(id: string) {
    return this.repo.findOne({ where: { id } });
  }
  updatePassword(id: string, passwordHash: string) {
    return this.repo.update(id, { password: passwordHash });
  }
}