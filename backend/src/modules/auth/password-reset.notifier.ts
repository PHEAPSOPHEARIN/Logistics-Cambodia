import { Injectable, Logger } from '@nestjs/common';

/** Placeholder until the mail/SMS worker exists (build step 5). */
@Injectable()
export class PasswordResetNotifier {
  private readonly logger = new Logger(PasswordResetNotifier.name);

  async send(email: string, token: string): Promise<void> {
    if (process.env.NODE_ENV === 'development') {
      this.logger.warn(`Password reset token for ${email}: ${token}`);
    } else {
      this.logger.error('Password reset requested, but no delivery channel is configured');
    }
  }
}
