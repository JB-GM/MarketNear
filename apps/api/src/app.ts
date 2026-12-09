import { webHost } from './web-host.js';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import { requestContext } from './middleware/request-context.js';
import type { Env } from './config/env.js';
import type { Models } from './config/database.js';
import type { EmailSender } from './email/email-sender.js';
import { AppError, errorHandler, notFound } from './middleware/error.js';
import { createAuthLimits } from './middleware/auth-rate-limit.js';
import { requireAuth } from './middleware/auth.js';
import { AuthService } from './modules/auth/auth.service.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { meRoutes } from './modules/users/me.routes.js';
import { zonesRoutes } from './modules/zones/zones.routes.js';
import { imagePathSchema } from '@marketnear/shared';
import { ImageStorage } from './modules/listings/image-storage.js';
import { ListingsService } from './modules/listings/listings.service.js';
import { listingsRoutes } from './modules/listings/listings.routes.js';
import { InteractionsService } from './modules/interactions/interactions.service.js';
import { contactRoutes, interactionsRoutes } from './modules/interactions/interactions.routes.js';
import { createMessageLimits } from './modules/messages/message-rate-limit.js';
import { MessagesService } from './modules/messages/messages.service.js';
import { messagesRoutes } from './modules/messages/messages.routes.js';
import { createReputationLimits } from './middleware/reputation-rate-limit.js';
import { ReviewsService } from './modules/reviews/reviews.service.js';
import { reviewsRoutes } from './modules/reviews/reviews.routes.js';
import { ReportsService } from './modules/reports/reports.service.js';
import { reportsRoutes } from './modules/reports/reports.routes.js';

export function createApp(options: {
  config: Env; models: Models; emailSender: EmailSender;
  now?: () => number; generateCode?: () => string; storageRoot?: string;
  checkDatabase?: () => Promise<void>;
  requestLogger?: (line: string) => void;
}) {
  const { config, models, emailSender } = options;
  const now = options.now ?? Date.now;
  const auth = new AuthService(models, emailSender, config, now, options.generateCode);
  const limits = createAuthLimits(config.OTP_SECRET, now);
  const storage = new ImageStorage(options.storageRoot ?? config.UPLOAD_ROOT);
  const listings = new ListingsService(models, storage, config.JWT_SECRET, now);
  const interactions = new InteractionsService(models, now);
  const messageLimits = createMessageLimits(now);
  const messages = new MessagesService(models, interactions, now);
  const reputationLimits = createReputationLimits(now);
  const reviews = new ReviewsService(models, interactions, now);
  const reports = new ReportsService(models, now);
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', config.TRUST_PROXY);
  app.use(requestContext(config.NODE_ENV === 'production', options.requestLogger));
  // blob: permite la vista previa local de fotos elegidas (URL.createObjectURL) antes de publicarlas.
  app.use(helmet({ contentSecurityPolicy: { directives: { imgSrc: ["'self'", 'data:', 'blob:'] } } }));
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next(); });
  app.use(cors({
    origin(origin, callback) {
      if (!origin || config.CORS_ORIGINS.includes(origin as typeof config.CORS_ORIGINS[number])) return callback(null, true);
      callback(new AppError(403, 'ORIGIN_NOT_ALLOWED', 'Origen no permitido.'));
    },
  }));
  app.use(express.json({ limit: '100kb' }));
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));
  app.get('/ready', async (_req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      if (!options.checkDatabase) throw new Error();
      await options.checkDatabase();
      res.json({ status: 'ready' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });
  app.use('/uploads', (req, _res, next) => {
    if (!imagePathSchema.safeParse('/uploads' + req.path).success) return next(new AppError(404, 'NOT_FOUND', 'Recurso no encontrado.'));
    next();
  }, express.static(storage.publicDirectory, {
    dotfiles: 'deny', index: false, redirect: false,
    setHeaders(res) {
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Cache-Control', 'no-cache');
    },
  }));
  app.use('/api/auth', authRoutes(auth, limits));
  app.use('/api/zones', zonesRoutes(models));
  app.use('/api/me', meRoutes(requireAuth(models, config, now), models));
  app.use('/api/listings', contactRoutes(requireAuth(models, config, now), interactions, messageLimits.initiate));
  app.use('/api', reviewsRoutes(requireAuth(models, config, now), reviews, reputationLimits));
  app.use('/api', reportsRoutes(requireAuth(models, config, now), reports, reputationLimits));
  app.use('/api/listings', listingsRoutes(requireAuth(models, config, now), listings, storage));
  app.use('/api', messagesRoutes(requireAuth(models, config, now), messages, messageLimits));
  app.use('/api/interactions', interactionsRoutes(requireAuth(models, config, now), interactions));
  if (config.WEB_ROOT) app.use(webHost(config.WEB_ROOT));
  app.use(notFound);
  app.use(errorHandler);
  return { app, auth, close: () => { limits.close(); messageLimits.close(); reputationLimits.close(); } };
}

