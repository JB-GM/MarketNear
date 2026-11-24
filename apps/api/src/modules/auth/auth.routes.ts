import { Router } from 'express';
import { requestOtpSchema, verifyOtpSchema } from '@marketnear/shared';
import { validateBody } from '../../middleware/validate.js';
import type { createAuthLimits } from '../../middleware/auth-rate-limit.js';
import type { AuthService } from './auth.service.js';
import { authController } from './auth.controller.js';

export function authRoutes(service: AuthService, limits: ReturnType<typeof createAuthLimits>) {
  const router = Router();
  const controller = authController(service);
  router.post('/request-otp', limits.requestIp, validateBody(requestOtpSchema), limits.cooldown, limits.requestEmail, controller.requestOtp);
  router.post('/verify-otp', limits.verifyIp, validateBody(verifyOtpSchema), limits.verifyEmail, controller.verifyOtp);
  return router;
}

