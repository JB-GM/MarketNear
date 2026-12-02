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
  async verify(): Promise<void> { await this.transport.verify(); }
  async sendOtp(email: string, code: string, purpose: 'verify-email' | 'reset-password' = 'verify-email'): Promise<void> {
    await this.transport.sendMail({
      from: this.user, to: email, subject: purpose === 'verify-email' ? 'Confirma tu correo en MarketNear' : 'Restablece tu contraseña de MarketNear',
      text: (purpose === 'verify-email' ? 'Tu código para confirmar tu correo es ' : 'Tu código para establecer una nueva contraseña es ')
        + code + '. Vence en 10 minutos. No lo compartas. Si no lo solicitaste, ignora este mensaje.',
    });
  }
}

