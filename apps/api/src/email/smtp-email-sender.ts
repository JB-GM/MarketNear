import nodemailer from 'nodemailer';
import type { EmailSender } from './email-sender.js';
import { renderOtpEmail, type OtpPurpose } from './email-template.js';
export class SmtpEmailSender implements EmailSender {
  private readonly transport;
  constructor(private readonly user: string, password: string, private readonly origin?: string) {
    this.transport = nodemailer.createTransport({
      service: 'gmail', auth: { user, pass: password },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
      disableFileAccess: true, disableUrlAccess: true,
    });
  }
  async verify(): Promise<void> { await this.transport.verify(); }
  async sendOtp(email: string, code: string, purpose: OtpPurpose = 'verify-email'): Promise<void> {
    const message = renderOtpEmail(code, purpose, this.origin);
    await this.transport.sendMail({
      from: { name: 'MarketNear', address: this.user }, to: email,
      subject: message.subject, text: message.text, html: message.html,
    });
  }
}
