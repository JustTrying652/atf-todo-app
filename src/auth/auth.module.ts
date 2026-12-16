import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { EmailService } from './email.service';
import { SessionsService } from './sessions.service';

@Module({
  imports: [UsersModule],
  controllers: [AuthController],
  providers: [AuthService, EmailService, SessionsService],
})
export class AuthModule {}
