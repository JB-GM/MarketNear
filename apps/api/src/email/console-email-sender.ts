import type { EmailSender } from './email-sender.js';
export class ConsoleEmailSender implements EmailSender {
  constructor(private readonly log: (line: string) => void = console.log) {}
  async sendOtp(email: string, code: string): Promise<void> {
    this.log('[SOLO DESARROLLO] OTP para ' + email + ': ' + code);
  }
}

