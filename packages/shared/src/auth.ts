import { z } from 'zod';

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());
export const requestOtpSchema = z.strictObject({ email: emailSchema });
export const verifyOtpSchema = requestOtpSchema.extend({ code: z.string().regex(/^[0-9]{6}$/) });
export const objectIdSchema = z.string().regex(/^[a-f0-9]{24}$/i);
export const publicUserSchema = z.strictObject({
  id: objectIdSchema, email: emailSchema, emailVerified: z.literal(true),
  name: z.string().nullable(), zoneId: objectIdSchema.nullable(),
  createdAt: z.iso.datetime(),
});
export const OTP_REQUEST_MESSAGE = 'Si el correo es válido, recibirás un código de acceso.';
export const requestOtpResponseSchema = z.strictObject({ message: z.literal(OTP_REQUEST_MESSAGE) });
export const meResponseSchema = z.strictObject({ user: publicUserSchema });
export const verifyOtpResponseSchema = meResponseSchema.extend({
  accessToken: z.string().min(1), tokenType: z.literal('Bearer'), expiresIn: z.literal(604800),
});
export const errorResponseSchema = z.strictObject({
  error: z.strictObject({ code: z.string(), message: z.string() }),
});
export type RequestOtp = z.infer<typeof requestOtpSchema>;
export type VerifyOtp = z.infer<typeof verifyOtpSchema>;
export type PublicUser = z.infer<typeof publicUserSchema>;
export type VerifyOtpResponse = z.infer<typeof verifyOtpResponseSchema>;

export const passwordSchema = z.string().min(12).max(128);
export const registerSchema = z.strictObject({ email: emailSchema, password: passwordSchema });
export const loginSchema = z.strictObject({ email: emailSchema, password: z.string().min(1).max(128) });
export const verifyEmailSchema = verifyOtpSchema;
export const forgotPasswordSchema = requestOtpSchema;
export const resetPasswordSchema = verifyOtpSchema.extend({ password: passwordSchema });
export const AUTH_CODE_MESSAGE = 'Si corresponde, recibirás un código por correo. Revisa también spam.';
export const authCodeResponseSchema = z.strictObject({ message: z.literal(AUTH_CODE_MESSAGE) });
export const PASSWORD_RESET_MESSAGE = 'Contraseña guardada. Inicia sesión con tu nueva contraseña.';
export const passwordResetResponseSchema = z.strictObject({ message: z.literal(PASSWORD_RESET_MESSAGE) });
export const sessionResponseSchema = verifyOtpResponseSchema;
export type Register = z.infer<typeof registerSchema>;
export type Login = z.infer<typeof loginSchema>;
export type ResetPassword = z.infer<typeof resetPasswordSchema>;

