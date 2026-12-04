const publicFields = new Set(['NODE_ENV', 'HOST', 'PORT', 'MONGODB_URI', 'PUBLIC_ORIGIN', 'WEB_ROOT', 'RENDER', 'CORS_ORIGINS', 'TRUST_PROXY', 'OTP_SECRET', 'JWT_SECRET', 'UPLOAD_ROOT', 'SMTP_USER', 'SMTP_PASS']);
export class ConfigurationError extends Error {
  readonly fields: string[];
  constructor(fields: string[]) {
    const safe = [...new Set(fields.filter(field => publicFields.has(field)))];
    super('Configuración inválida. Revisar variables: ' + (safe.join(', ') || 'configuración general') + '. No se muestran sus valores.');
    this.name = 'ConfigurationError';
    this.fields = safe;
  }
}
