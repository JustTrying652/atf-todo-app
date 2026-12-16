import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import * as crypto from 'crypto';
import type { CookieOptions, Response } from 'express';
import type { User } from '../db/schema';
import { toPublicUser, UsersService } from '../users/users.service';
import { EmailService } from './email.service';
import { SessionsService, sha256 } from './sessions.service';
import type { LoginDto } from './dto/login.dto';
import type { RegisterDto } from './dto/register.dto';

export const REFRESH_COOKIE = 'refresh_token';

@Injectable()
export class AuthService {
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private configService: ConfigService,
    private emailService: EmailService,
    private sessionsService: SessionsService,
  ) {}

  async register(dto: RegisterDto, res: Response) {
    const duplicate = () =>
      new ConflictException('An account with this email already exists');

    if (await this.usersService.findByEmail(dto.email)) throw duplicate();

    const passwordHash = await bcrypt.hash(dto.password, 12);

    let user: User;
    try {
      user = await this.usersService.create({
        email: dto.email,
        name: dto.name || dto.email.split('@')[0],
        passwordHash,
      });
    } catch (err) {
      // Two sign-ups for the same email at the same moment.
      if (isUniqueViolation(err)) throw duplicate();
      throw err;
    }

    return this.startSession(user, res);
  }

  async login(dto: LoginDto, res: Response) {
    const user = await this.usersService.findByEmail(dto.email);
    const passwordMatch =
      user && (await bcrypt.compare(dto.password, user.passwordHash));

    if (!user || !passwordMatch) {
      throw new UnauthorizedException('Incorrect email or password');
    }

    return this.startSession(user, res);
  }

  async refresh(refreshToken: string | undefined, res: Response) {
    const userId = refreshToken
      ? await this.sessionsService.findUserId(refreshToken)
      : null;
    const user = userId ? await this.usersService.findById(userId) : null;

    if (!user) {
      this.clearRefreshCookie(res);
      throw new UnauthorizedException('Your session has expired');
    }

    // The refresh token is not rotated, so two tabs refreshing at the same
    // moment can't log each other out. It still expires after 7 days.
    return {
      accessToken: await this.signAccessToken(user),
      user: toPublicUser(user),
    };
  }

  async logout(refreshToken: string | undefined, res: Response) {
    if (refreshToken) await this.sessionsService.revoke(refreshToken);
    this.clearRefreshCookie(res);
    return { message: 'Logged out' };
  }

  async forgotPassword(email: string) {
    const message =
      'If an account with that email exists, a reset link has been sent';
    const user = await this.usersService.findByEmail(email);
    if (!user) return { message };

    const token = crypto.randomBytes(32).toString('hex');
    await this.usersService.update(user.id, {
      resetTokenHash: sha256(token),
      resetTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
    });
    void this.emailService.sendResetPasswordEmail(user.email, token);

    return { message };
  }

  async resetPassword(token: string, newPassword: string) {
    const user = await this.usersService.findByResetTokenHash(sha256(token));

    if (
      !user ||
      !user.resetTokenExpiresAt ||
      user.resetTokenExpiresAt < new Date()
    ) {
      throw new BadRequestException(
        'This reset link is invalid or has expired. Please request a new one',
      );
    }

    await this.usersService.update(user.id, {
      passwordHash: await bcrypt.hash(newPassword, 12),
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    });
    // Sign out every device.
    await this.sessionsService.revokeAllForUser(user.id);

    return { message: 'Password reset. You can now log in.' };
  }

  private signAccessToken(user: User) {
    return this.jwtService.signAsync(
      { sub: user.id, role: user.role },
      {
        secret: this.configService.getOrThrow<string>('JWT_ACCESS_SECRET'),
        expiresIn: this.configService.get('JWT_ACCESS_EXPIRES_IN', '15m'),
      },
    );
  }

  private async startSession(user: User, res: Response) {
    const [accessToken, session] = await Promise.all([
      this.signAccessToken(user),
      this.sessionsService.create(user.id),
    ]);

    res.cookie(REFRESH_COOKIE, session.token, {
      ...this.cookieOptions(),
      expires: session.expiresAt,
    });

    return { accessToken, user: toPublicUser(user) };
  }

  private clearRefreshCookie(res: Response) {
    res.clearCookie(REFRESH_COOKIE, this.cookieOptions());
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.configService.get('NODE_ENV') === 'production',
      // Frontend and API are served from the same origin.
      sameSite: 'strict',
      path: '/api/auth',
    };
  }
}

function isUniqueViolation(err: unknown) {
  const e = err as { code?: string; cause?: { code?: string } };
  return e?.code === '23505' || e?.cause?.code === '23505';
}
