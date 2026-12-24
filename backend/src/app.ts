import express from 'express';
import cors from 'cors';
import path from 'path';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { env } from './config/env';
import { authenticate } from './middleware/auth';
import { validateCsrfToken } from './middleware/csrf';
import { securityHeaders, deviceInfoParser } from './middleware/security';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { registerRoutes } from './routes';
import { setupSwagger } from './docs/swagger';

const app = express();
app.set('trust proxy', 1);

if (!env.isProduction()) {
  setupSwagger(app);
}

app.use(securityHeaders);
const allowedOrigins = new Set(
  [
    env.corsOrigin,
    ...(env.isProduction() ? [] : ['http://localhost:3000', 'http://127.0.0.1:3000', 'http://localhost:5173', 'http://127.0.0.1:5173']),
  ]
    .filter(Boolean)
    .flatMap((o) => o.split(',').map((s) => s.trim()))
);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin || allowedOrigins.has(origin)) {
      callback(null, true);
      return;
    }
    callback(null, false);
  },
  credentials: true,
}));

const uploadRoot = path.resolve(env.uploadPath);
app.use(
  '/uploads/profile-images',
  express.static(path.join(uploadRoot, 'profile-images'), {
    fallthrough: false,
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);
app.use(
  '/uploads',
  authenticate,
  express.static(uploadRoot, {
    setHeaders: (res) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Content-Disposition', 'attachment');
    },
  })
);

app.use(compression());
app.use(cookieParser(env.cookieSecret));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(deviceInfoParser);
app.use(requestLogger);

app.use(env.apiPrefix, apiLimiter);

const CSRF_EXEMPT_PATHS = new Set([
  '/auth/login',
  '/auth/login/2fa',
  '/auth/refresh',
  '/auth/forgot-password',
  '/auth/reset-password',
  '/auth/verify-email',
  '/auth/resend-verification',
  '/auth/register',
  '/auth/signup',
  '/pwa/events',
]);

app.use(env.apiPrefix, (req, res, next) => {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method) || CSRF_EXEMPT_PATHS.has(req.path)) {
    next();
    return;
  }
  void validateCsrfToken(req, res, next);
});

registerRoutes(app);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
