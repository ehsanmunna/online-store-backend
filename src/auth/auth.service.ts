import { BadRequestException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import * as crypto from 'crypto';
import { UsersService } from '../users/users.service';
import { TokensService } from '../tokens/tokens.service';
import { RolesService } from '../roles/roles.service';
import { User } from '../users/user.entity';
import * as passwordHasher from './aspnet-identity-password-hasher';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthResponseDto } from './dto/auth-response.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { JwtPayload } from './jwt-payload.interface';

const SALT_ROUNDS = 10;
const TOKEN_EXPIRY_HOURS = 1;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly tokensService: TokensService,
    private readonly rolesService: RolesService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new BadRequestException('A user with this email already exists.');
    }

    const passwordHash = await passwordHasher.hash(dto.password);
    const user = await this.usersService.create({
      email: dto.email,
      passwordHash,
      firstName: dto.firstName,
      lastName: dto.lastName
    });

    await this.rolesService.ensureCustomerRoleAndAssign(user.id);

    return this.buildAuthResponse(user);
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user || !user.passwordHash) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    const isValid = await passwordHasher.verify(dto.password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Invalid email or password.');
    }

    return this.buildAuthResponse(user);
  }

  async forgotPassword(dto: ForgotPasswordDto): Promise<{ message: string }> {
    const user = await this.usersService.findByEmail(dto.email);

    // Always return success to prevent user enumeration
    if (!user) {
      return { message: 'If an account with that email exists, a password reset link has been sent.' };
    }

    // Generate token
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = await bcrypt.hash(token, SALT_ROUNDS);
    const expiresAt = new Date(Date.now() + TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);

    await this.tokensService.create(user.id, tokenHash, expiresAt);

    // In production, send email with reset link
    // For now, log to console
    console.log(`Password reset token for ${user.email}: ${token}`);
    console.log(`Reset link: ${this.configService.get<string>('FRONTEND_URL', 'http://localhost:3000')}/reset-password?token=${token}`);

    return { message: 'If an account with that email exists, a password reset link has been sent.' };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<{ message: string }> {
    // Find token by hashing the provided token and comparing
    const tokens = await this.tokensService.findAll();
    let validToken = null;

    for (const t of tokens) {
      if (t.usedAt) continue;
      if (t.expiresAt < new Date()) continue;

      const isValid = await bcrypt.compare(dto.token, t.tokenHash);
      if (isValid) {
        validToken = t;
        break;
      }
    }

    if (!validToken) {
      throw new BadRequestException('Invalid or expired reset token.');
    }

    // Update password
    const user = await this.usersService.findById(validToken.userId);
    if (!user) {
      throw new BadRequestException('User not found.');
    }

    const passwordHash = await passwordHasher.hash(dto.newPassword);
    await this.usersService.updatePassword(user.id, passwordHash);

    // Mark token as used
    await this.tokensService.markAsUsed(validToken.id);

    return { message: 'Password has been reset successfully.' };
  }

  private async buildAuthResponse(user: User): Promise<AuthResponseDto> {
    const expiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '1h');
    const roles = await this.rolesService.findRoleNamesForUser(user.id);
    const payload: JwtPayload = {
      sub: user.id,
      email: user.email ?? '',
      firstName: user.firstName,
      lastName: user.lastName,
      roles
    };

    const accessToken = this.jwtService.sign(payload, { expiresIn });
    const expiresAtUtc = new Date(Date.now() + parseExpiryMs(expiresIn)).toISOString();

    return {
      accessToken,
      expiresAtUtc,
      email: user.email ?? '',
      firstName: user.firstName,
      lastName: user.lastName,
      roles
    };
  }
}

function parseExpiryMs(expiresIn: string): number {
  const match = /^(\d+)([smhd])$/.exec(expiresIn);
  if (!match) return 60 * 60 * 1000;

  const value = Number(match[1]);
  const unit = match[2];
  const unitMs: Record<string, number> = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return value * (unitMs[unit] ?? 3_600_000);
}
