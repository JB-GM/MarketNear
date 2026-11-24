import nodemailer from 'nodemailer';
import type { EmailSender } from './email-sender.js';
export class SmtpEmailSender implements EmailSender {
  private readonly transport;
  constructor(private readonly user: string, password: string) {
    this.transport = nodemailer.createTransport({
      service: 'gmail', auth: { user, pass: password },
      connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 15_000,
      disableFileAccess: true, disableUrlAccess: true,
    });
  }
  async sendOtp(email: string, code: string): Promise<void> {
    await this.transport.sendMail({
      from: this.user, to: email, subject: 'Tu código de MarketNear',
      text: 'Tu código de acceso es ' + code + '. Vence en 10 minutos. Si no lo solicitaste, ignora este mensaje.',
    });
  }
}

