import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Resend } from 'resend';

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly resend: Resend | null;

  constructor(private readonly configService: ConfigService) {
    const apiKey = this.configService.get<string>('RESEND_API_KEY');
    // Without a key, emails are logged instead of sent, so the app still
    // boots locally and on hosts where email isn't set up.
    this.resend = apiKey ? new Resend(apiKey) : null;
  }

  async sendResetPasswordEmail(email: string, token: string) {
    const appUrl = this.configService.get<string>(
      'APP_URL',
      'http://localhost:3000',
    );
    // Points at the frontend page, which posts to /api/auth/reset-password.
    const resetUrl = `${appUrl}/reset-password?token=${token}`;

    if (!this.resend) {
      this.logger.log(`Password reset link for ${email}: ${resetUrl}`);
      return;
    }

    try {
      await this.resend.emails.send({
        from: this.configService.get<string>(
          'EMAIL_FROM',
          'onboarding@resend.dev',
        ),
        to: email,
        subject: 'Reset your password',
        html: `
<h2>Reset your password</h2>
<p>Click the link below to choose a new password. The link expires in 1 hour.</p>
<p><a href="${resetUrl}">Reset password</a></p>
<p>If you didn't ask for this, you can ignore this email.</p>
`,
      });
    } catch (err) {
      this.logger.error(`Failed to send reset email to ${email}`, err);
    }
  }
}
