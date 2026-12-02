import { createHmac, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { registerSchema, loginSchema, verifyEmailSchema, forgotPasswordSchema, resetPasswordSchema,
  type Register, type Login, type RequestOtp, type VerifyOtp, type ResetPassword } from '@marketnear/shared';
import type { Models } from '../../config/database.js';
import type { Env } from '../../config/env.js';
import type { EmailSender } from '../../email/email-sender.js';
import { AppError, invalidOtp, unavailable } from '../../middleware/error.js';
import { serializeUser } from '../users/user.serializer.js';
import { hashPassword, verifyPassword } from './password.js';

type Purpose = 'verify-email' | 'reset-password';
function duplicateKey(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 11000;
}
export class AuthService {
  constructor(
    private readonly models: Models, private readonly sender: EmailSender,
    private readonly config: Env, private readonly now: () => number = Date.now,
    private readonly generateCode: () => string = () => String(randomInt(0, 1_000_000)).padStart(6, '0'),
  ) {}
  private digest(email: string, generation: string, purpose: Purpose, code: string): Buffer {
    return createHmac('sha256', Buffer.from(this.config.OTP_SECRET, 'hex'))
      .update(JSON.stringify([email, generation, purpose, code])).digest();
  }
  private async issue(email: string, purpose: Purpose, pendingPasswordHash: string | null, credentialHash: string | null) {
    const code = this.generateCode();
    if (!/^[0-9]{6}$/.test(code)) throw new Error('Generador OTP inválido.');
    const generation = randomUUID();
    const value = {
      codeHash: this.digest(email, generation, purpose, code).toString('hex'),
      generation, purpose, pendingPasswordHash, credentialHash,
      expiresAt: new Date(this.now() + 600_000), attempts: 0, version: 0,
    };
    try {
      try {
        await this.models.Otp.updateOne({ email }, { $set: value }, { upsert: true, runValidators: true });
      } catch (error) {
        if (!duplicateKey(error)) throw error;
        await this.models.Otp.updateOne({ email }, { $set: value }, { upsert: true, runValidators: true });
      }
      await this.sender.sendOtp(email, code, purpose);
    } catch {
      // Un envío anterior fallido no borra una generación posterior.
      await this.models.Otp.deleteOne({ email, generation }).catch(() => {});
      throw unavailable();
    }
  }
  private async consume(email: string, code: string, purpose: Purpose) {
    let generation: string | undefined;
    for (let retry = 0; retry < 8; retry++) {
      const otp = await this.models.Otp.findOne({ email, purpose }).select('+pendingPasswordHash +credentialHash').lean();
      if (!otp || otp.expiresAt.getTime() <= this.now() || otp.attempts >= 5) throw invalidOtp();
      if (generation !== undefined && generation !== otp.generation) throw invalidOtp();
      generation = otp.generation;
      const stored = Buffer.from(otp.codeHash, 'hex');
      const supplied = this.digest(email, generation, purpose, code);
      const filter = { _id: otp._id, generation, purpose, version: otp.version,
        expiresAt: { $gt: new Date(this.now()) }, attempts: { $lt: 5 } };
      if (stored.length === supplied.length && timingSafeEqual(stored, supplied)) {
        if ((await this.models.Otp.deleteOne(filter)).deletedCount === 1) return otp;
      } else if ((await this.models.Otp.updateOne(filter, { $inc: { attempts: 1, version: 1 } })).modifiedCount === 1) {
        throw invalidOtp();
      }
    }
    throw invalidOtp();
  }
  private session(user: Parameters<typeof serializeUser>[0] & { sessionVersion?: number }) {
    const accessToken = jwt.sign({ iat: Math.floor(this.now() / 1000), sv: user.sessionVersion ?? 0 },
      Buffer.from(this.config.JWT_SECRET, 'hex'), {
        algorithm: 'HS256', subject: user._id.toString(), expiresIn: 604800,
        issuer: 'marketnear-api', audience: 'marketnear-clients',
      });
    return { accessToken, tokenType: 'Bearer' as const, expiresIn: 604800 as const, user: serializeUser(user) };
  }
  async register(input: Register) {
    const { email, password } = registerSchema.parse(input);
    const passwordHash = await hashPassword(password);
    if (await this.models.User.exists({ email, emailVerified: true })) return;
    await this.issue(email, 'verify-email', passwordHash, null);
  }
  async verifyEmail(input: VerifyOtp) {
    const { email, code } = verifyEmailSchema.parse(input);
    const otp = await this.consume(email, code, 'verify-email');
    if (!otp.pendingPasswordHash) throw invalidOtp();
    try {
      // Una cuenta verificada nunca se sobrescribe desde el registro.
      const user = await this.models.User.findOneAndUpdate({ email, emailVerified: false }, {
        $set: { emailVerified: true, passwordHash: otp.pendingPasswordHash },
        $setOnInsert: { createdAt: new Date(this.now()) }, $inc: { sessionVersion: 1 },
      }, { upsert: true, returnDocument: 'after', runValidators: true }).orFail();
      return this.session(user);
    } catch (error) {
      if (duplicateKey(error)) throw invalidOtp();
      throw unavailable();
    }
  }
  async login(input: Login) {
    const { email, password } = loginSchema.parse(input);
    const user = await this.models.User.findOne({ email }).select('+passwordHash').lean();
    const matches = await verifyPassword(password, user?.passwordHash);
    if (!user || !user.emailVerified || !matches) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Correo o contraseña incorrectos. Si aún no tienes contraseña, usa «Olvidé mi contraseña».');
    }
    return this.session(user);
  }
  async forgotPassword(input: RequestOtp) {
    const { email } = forgotPasswordSchema.parse(input);
    const user = await this.models.User.findOne({ email, emailVerified: true }).select('+passwordHash').lean();
    if (!user) return;
    await this.issue(email, 'reset-password', null, user.passwordHash ?? null);
  }
  async resetPassword(input: ResetPassword) {
    const { email, code, password } = resetPasswordSchema.parse(input);
    const passwordHash = await hashPassword(password);
    const otp = await this.consume(email, code, 'reset-password');
    const result = await this.models.User.updateOne({ email, emailVerified: true, passwordHash: otp.credentialHash ?? null }, {
      $set: { passwordHash }, $inc: { sessionVersion: 1 },
    }, { runValidators: true });
    if (result.modifiedCount !== 1) throw invalidOtp();
  }
}
