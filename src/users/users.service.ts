import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomUUID } from 'crypto';
import { User } from './user.entity';

@Injectable()
export class UsersService {
  constructor(@InjectRepository(User) private readonly usersRepository: Repository<User>) {}

  findByEmail(email: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { normalizedEmail: email.toUpperCase() } });
  }

  findById(id: string): Promise<User | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async create(data: { email: string; passwordHash: string; firstName: string; lastName: string }): Promise<User> {
    const normalized = data.email.toUpperCase();
    const user = this.usersRepository.create({
      id: randomUUID(),
      email: data.email,
      normalizedEmail: normalized,
      userName: data.email,
      normalizedUserName: normalized,
      passwordHash: data.passwordHash,
      firstName: data.firstName,
      lastName: data.lastName,
      emailConfirmed: false,
      phoneNumberConfirmed: false,
      twoFactorEnabled: false,
      lockoutEnabled: true,
      accessFailedCount: 0,
      securityStamp: randomUUID(),
      concurrencyStamp: randomUUID(),
      createdAt: new Date()
    });
    return this.usersRepository.save(user);
  }

  async updatePassword(id: string, passwordHash: string): Promise<void> {
    await this.usersRepository.update(id, { passwordHash });
  }
}
