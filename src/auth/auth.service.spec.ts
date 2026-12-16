
import {
  BadRequestException,
  ConflictException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcryptjs';
import type { Response } from 'express';
import type { User } from '../db/schema';
import { UsersService } from '../users/users.service';
import { EmailService } from './email.service';
import { AuthService, REFRESH_COOKIE } from './auth.service';
import { SessionsService } from './sessions.service';

jest.mock('../users/users.service', () => ({
  UsersService: class UsersService {},
  toPublicUser: (user: any) => ({
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
  }),
}));

jest.mock('./sessions.service', () => ({
  SessionsService: class SessionsService {},
  sha256: (value: string) =>
    require('crypto').createHash('sha256').update(value).digest('hex'),
}));

jest.mock('bcryptjs', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  let authService: AuthService;

  let usersService: UsersService;
  let jwtService: JwtService;
  let configService: ConfigService;
  let emailService: EmailService;
  let sessionsService: SessionsService;

  let response: Response;

  const testUser = (): User =>
    ({
      id: 'user-123',
      email: 'alice@example.com',
      name: 'Alice',
      role: 'user',
      passwordHash: 'hashed-password',
      resetTokenHash: null,
      resetTokenExpiresAt: null,
    }) as User;

  beforeEach(() => {
    jest.clearAllMocks();

    usersService = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      findByResetTokenHash: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    } as unknown as UsersService;

    jwtService = {
      signAsync: jest.fn().mockResolvedValue('access-token'),
    } as unknown as JwtService;

    configService = {
      getOrThrow: jest.fn().mockReturnValue('test-secret'),
      get: jest.fn().mockReturnValue('15m'),
    } as unknown as ConfigService;

    emailService = {
      sendResetPasswordEmail: jest.fn().mockResolvedValue(undefined),
    } as unknown as EmailService;

    sessionsService = {
      create: jest.fn().mockResolvedValue({
        token: 'refresh-token',
        expiresAt: new Date('2027-01-01T00:00:00Z'),
      }),
      findUserId: jest.fn(),
      revoke: jest.fn().mockResolvedValue(undefined),
      revokeAllForUser: jest.fn().mockResolvedValue(undefined),
    } as unknown as SessionsService;

    response = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as unknown as Response;

    authService = new AuthService(
      usersService,
      jwtService,
      configService,
      emailService,
      sessionsService,
    );
  });

  describe('register', () => {
    it('should register a user and create a session', async () => {
      const user = testUser();

      jest.spyOn(bcrypt, 'hash').mockResolvedValue('hashed-password' as never);
      jest.spyOn(usersService, 'findByEmail').mockResolvedValue(undefined as never);
      jest.spyOn(usersService, 'create').mockResolvedValue(user as never);

      const result = await authService.register(
        {
          email: 'alice@example.com',
          password: 'Password123!',
          name: 'Alice',
        },
        response,
      );

      expect(usersService.create).toHaveBeenCalledWith({
        email: 'alice@example.com',
        name: 'Alice',
        passwordHash: 'hashed-password',
      });

      expect(sessionsService.create).toHaveBeenCalledWith(user.id);
      expect(jwtService.signAsync).toHaveBeenCalled();

      expect(response.cookie).toHaveBeenCalledWith(
        REFRESH_COOKIE,
        'refresh-token',
        expect.objectContaining({
          httpOnly: true,
          sameSite: 'strict',
          path: '/api/auth',
        }),
      );

      expect(result).toEqual({
        accessToken: 'access-token',
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      });
    });

    it('should reject registration when the email already exists', async () => {
      jest
        .spyOn(usersService, 'findByEmail')
        .mockResolvedValue(testUser() as never);

      await expect(
        authService.register(
          {
            email: 'alice@example.com',
            password: 'Password123!',
            name: 'Alice',
          },
          response,
        ),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(usersService.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('should log in a user with correct credentials', async () => {
      const user = testUser();

      jest
        .spyOn(usersService, 'findByEmail')
        .mockResolvedValue(user as never);

      jest.spyOn(bcrypt, 'compare').mockResolvedValue(true as never);

      const result = await authService.login(
        {
          email: 'alice@example.com',
          password: 'Password123!',
        },
        response,
      );

      expect(bcrypt.compare).toHaveBeenCalledWith(
        'Password123!',
        user.passwordHash,
      );

      expect(sessionsService.create).toHaveBeenCalledWith(user.id);
      expect(result.accessToken).toBe('access-token');
      expect(result.user.email).toBe(user.email);
    });

    it('should reject login with an incorrect password', async () => {
      jest
        .spyOn(usersService, 'findByEmail')
        .mockResolvedValue(testUser() as never);

      jest.spyOn(bcrypt, 'compare').mockResolvedValue(false as never);

      await expect(
        authService.login(
          {
            email: 'alice@example.com',
            password: 'WrongPassword',
          },
          response,
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(sessionsService.create).not.toHaveBeenCalled();
    });
  });

  describe('refresh', () => {
    it('should reject an expired or missing refresh session', async () => {
      jest
        .spyOn(sessionsService, 'findUserId')
        .mockResolvedValue(null as never);

      await expect(
        authService.refresh('invalid-refresh-token', response),
      ).rejects.toBeInstanceOf(UnauthorizedException);

      expect(response.clearCookie).toHaveBeenCalledWith(
        REFRESH_COOKIE,
        expect.objectContaining({
          path: '/api/auth',
        }),
      );
    });
  });

  describe('logout', () => {
    it('should revoke the refresh session and clear the cookie', async () => {
      const result = await authService.logout('refresh-token', response);

      expect(sessionsService.revoke).toHaveBeenCalledWith('refresh-token');

      expect(response.clearCookie).toHaveBeenCalledWith(
        REFRESH_COOKIE,
        expect.objectContaining({
          path: '/api/auth',
        }),
      );

      expect(result).toEqual({ message: 'Logged out' });
    });
  });

  describe('resetPassword', () => {
    it('should reject an invalid or expired reset token', async () => {
      jest
        .spyOn(usersService, 'findByResetTokenHash')
        .mockResolvedValue(undefined as never);

      await expect(
        authService.resetPassword('invalid-token', 'NewPassword123!'),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(usersService.update).not.toHaveBeenCalled();
    });

    it('should update the password and revoke all existing sessions', async () => {
      const user = {
        ...testUser(),
        resetTokenHash: 'valid-token-hash',
        resetTokenExpiresAt: new Date(Date.now() + 60 * 60 * 1000),
      } as User;

      jest
        .spyOn(usersService, 'findByResetTokenHash')
        .mockResolvedValue(user as never);

      jest.spyOn(bcrypt, 'hash').mockResolvedValue('new-hashed-password' as never);

      const result = await authService.resetPassword(
        'valid-token',
        'NewPassword123!',
      );

      expect(usersService.update).toHaveBeenCalledWith(
        user.id,
        expect.objectContaining({
          passwordHash: 'new-hashed-password',
          resetTokenHash: null,
          resetTokenExpiresAt: null,
        }),
      );

      expect(sessionsService.revokeAllForUser).toHaveBeenCalledWith(user.id);

      expect(result).toEqual({
        message: 'Password reset. You can now log in.',
      });
    });
  });
});
