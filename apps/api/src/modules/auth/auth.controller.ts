import type { RequestHandler } from 'express';
import { OTP_REQUEST_MESSAGE, verifyOtpResponseSchema } from '@marketnear/shared';
import type { AuthService } from './auth.service.js';

export function authController(service: AuthService): { requestOtp: RequestHandler; verifyOtp: RequestHandler } {
  return {
    async requestOtp(req, res) {
      await service.requestOtp(req.body);
      res.status(202).json({ message: OTP_REQUEST_MESSAGE });
    },
    async verifyOtp(req, res) {
      res.json(verifyOtpResponseSchema.parse(await service.verifyOtp(req.body)));
    },
  };
}

