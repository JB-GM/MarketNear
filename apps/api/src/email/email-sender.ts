import type { Env } from '../config/env.js';
import { ConsoleEmailSender } from './console-email-sender.js';
import { SmtpEmailSender } from './smtp-email-sender.js';

export interface EmailSender { sendOtp(email: string, code: string, purpose?: 'verify-email' | 'reset-password'): Promise<void>; }
export function createEmailSender(config: Env, log?: (line: string) => void): EmailSender {
  if (config.SMTP_USER && config.SMTP_PASS) return new SmtpEmailSender(config.SMTP_USER, config.SMTP_PASS, config.PUBLIC_ORIGIN);
  if (!config.SMTP_USER && !config.SMTP_PASS && config.NODE_ENV === 'development') return new ConsoleEmailSender(log);
  throw new Error('SMTP completo requerido fuera de desarrollo.');
}

