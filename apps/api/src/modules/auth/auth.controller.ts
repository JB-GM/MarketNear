import type { RequestHandler } from 'express';
import { AUTH_CODE_MESSAGE, PASSWORD_RESET_MESSAGE, sessionResponseSchema } from '@marketnear/shared';
import type { AuthService } from './auth.service.js';

export function authController(service: AuthService): Record<'register' | 'verifyEmail' | 'login' | 'forgotPassword' | 'resetPassword', RequestHandler> {
  return {
    async register(req, res) { await service.register(req.body); res.status(202).json({ message: AUTH_CODE_MESSAGE }); },
    async verifyEmail(req, res) { res.json(sessionResponseSchema.parse(await service.verifyEmail(req.body))); },
    async login(req, res) { res.json(sessionResponseSchema.parse(await service.login(req.body))); },
    async forgotPassword(req, res) { await service.forgotPassword(req.body); res.status(202).json({ message: AUTH_CODE_MESSAGE }); },
    async resetPassword(req, res) { await service.resetPassword(req.body); res.json({ message: PASSWORD_RESET_MESSAGE }); },
  };
}
