import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { requestOtpSchema, verifyOtpSchema, type RequestOtp, type VerifyOtp, type VerifyOtpResponse } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import type { Env } from '../../config/env.js';
import type { EmailSender } from '../../email/email-sender.js';
import { invalidOtp, unavailable } from '../../middleware/error.js';
import { serializeUser } from '../users/user.serializer.js';
import { findOrCreateVerifiedUser } from '../users/user.service.js';

function duplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}
export class AuthService {
  constructor(
    private readonly models: Models, private readonly sender: EmailSender,
    private readonly config: Env, private readonly now: () => number = Date.now,
    private readonly generateCode: () => string = () => String(randomInt(0, 1_000_000)).padStart(6, '0'),
  ) {}
  private digest(email: string, generation: string, code: string): Buffer {
    return createHmac('sha256', Buffer.from(this.config.OTP_SECRET, 'hex'))
      .update(JSON.stringify([email, generation, code])).digest();
  }
  async requestOtp(input: RequestOtp): Promise<void> {
    const { email } = requestOtpSchema.parse(input);
    const code = this.generateCode();
    if (!/^[0-9]{6}$/.test(code)) throw new Error('Generador OTP inválido.');
    const generation = randomUUID();
    const value = {
      codeHash: this.digest(email, generation, code).toString('hex'),
      generation, expiresAt: new Date(this.now() + 600_000), attempts: 0, version: 0,
    };
    try {
      try {
        await this.models.Otp.updateOne({ email }, { $set: value }, { upsert: true, runValidators: true });
      } catch (error) {
        if (!duplicateKey(error)) throw error;
        // Un upsert simultáneo insertó el email: reemplazar el documento que ya existe.
        await this.models.Otp.updateOne({ email }, { $set: value }, { upsert: true, runValidators: true });
      }
    } catch { throw unavailable(); }
    try {
      await this.sender.sendOtp(email, code);
    } catch {
      // Una entrega vieja fallida nunca puede invalidar una nueva generación.
      await this.models.Otp.deleteOne({ email, generation }).catch(() => {});
      throw unavailable();
    }
  }
  async verifyOtp(input: VerifyOtp): Promise<VerifyOtpResponse> {
    const { email, code } = verifyOtpSchema.parse(input);
    let generation: string | undefined;
    let consumed = false;
    // Cinco fallos pueden competir; reintentar CAS de esa misma generación, jamás otra.
    for (let retry = 0; retry < 8; retry++) {
      const otp = await this.models.Otp.findOne({ email }).lean();
      if (!otp || otp.expiresAt.getTime() <= this.now() || otp.attempts >= 5) throw invalidOtp();
      if (generation !== undefined && generation !== otp.generation) throw invalidOtp();
      generation = otp.generation;
      const stored = Buffer.from(otp.codeHash, 'hex');
      const supplied = this.digest(email, generation, code);
      const matches = stored.length === supplied.length && timingSafeEqual(stored, supplied);
      const filter = {
        _id: otp._id, generation, version: otp.version,
        expiresAt: { $gt: new Date(this.now()) }, attempts: { $lt: 5 },
      };
      if (matches) {
        const result = await this.models.Otp.deleteOne(filter);
        if (result.deletedCount === 1) { consumed = true; break; }
      } else {
        const result = await this.models.Otp.updateOne(filter, { $inc: { attempts: 1, version: 1 } });
        if (result.modifiedCount === 1) throw invalidOtp();
      }
    }
    if (!consumed) throw invalidOtp();
    try {
      const user = await findOrCreateVerifiedUser(this.models, email, this.now());
      const accessToken = jwt.sign({ iat: Math.floor(this.now() / 1000) }, Buffer.from(this.config.JWT_SECRET, 'hex'), {
        algorithm: 'HS256', subject: user._id.toString(), expiresIn: 604800,
        issuer: 'marketnear-api', audience: 'marketnear-clients',
      });
      return { accessToken, tokenType: 'Bearer', expiresIn: 604800, user: serializeUser(user) };
    } catch { throw unavailable(); }
  }
}

