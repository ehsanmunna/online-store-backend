import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan, IsNull } from 'typeorm';
import { PasswordResetToken } from './password-reset-token.entity';

@Injectable()
export class TokensService {
  constructor(
    @InjectRepository(PasswordResetToken)
    private readonly tokensRepository: Repository<PasswordResetToken>
  ) {}

  async create(userId: string, tokenHash: string, expiresAt: Date): Promise<PasswordResetToken> {
    const token = this.tokensRepository.create({ userId, tokenHash, expiresAt });
    return this.tokensRepository.save(token);
  }

  async findByTokenHash(tokenHash: string): Promise<PasswordResetToken | null> {
    return this.tokensRepository.findOne({ where: { tokenHash, usedAt: IsNull() } });
  }

  async findAll(): Promise<PasswordResetToken[]> {
    return this.tokensRepository.find();
  }

  async markAsUsed(id: string): Promise<void> {
    await this.tokensRepository.update(id, { usedAt: new Date() });
  }

  async cleanupExpired(): Promise<void> {
    await this.tokensRepository.delete({ expiresAt: LessThan(new Date()) });
  }
}
