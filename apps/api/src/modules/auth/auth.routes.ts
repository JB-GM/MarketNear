import { Router } from 'express';
import { registerSchema, loginSchema, verifyEmailSchema, forgotPasswordSchema, resetPasswordSchema } from '@marketnear/shared';
import { validateBody } from '../../middleware/validate.js';
import type { createAuthLimits } from '../../middleware/auth-rate-limit.js';
import type { AuthService } from './auth.service.js';
import { authController } from './auth.controller.js';

export function authRoutes(service: AuthService, limits: ReturnType<typeof createAuthLimits>) {
  const router = Router();
  const c = authController(service);
  router.post('/register', limits.requestIp, validateBody(registerSchema), limits.cooldown, limits.requestEmail, c.register);
  router.post('/verify-email', limits.verifyIp, validateBody(verifyEmailSchema), limits.verifyEmail, c.verifyEmail);
  router.post('/login', limits.loginIp, validateBody(loginSchema), limits.loginEmail, c.login);
  router.post('/forgot-password', limits.requestIp, validateBody(forgotPasswordSchema), limits.cooldown, limits.requestEmail, c.forgotPassword);
  router.post('/reset-password', limits.verifyIp, validateBody(resetPasswordSchema), limits.verifyEmail, c.resetPassword);
  return router;
}
