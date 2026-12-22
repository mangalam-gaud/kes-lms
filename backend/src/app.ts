import express from 'express';
import cors from 'cors';
import path from 'path';
import cookieParser from 'cookie-parser';
import compression from 'compression';
import { env } from './config/env';
import { authenticate } from './middleware/auth';
import { securityHeaders, deviceInfoParser } from './middleware/security';
import { apiLimiter } from './middleware/rateLimiter';
import { errorHandler, notFoundHandler } from './middleware/errorHandler';
import { requestLogger } from './middleware/requestLogger';
import { registerRoutes } from './routes';
import { setupSwagger } from './docs/swagger';

const app = express();

setupSwagger(app);

app.use(securityHeaders);
app.use(cors({
  origin: env.corsOrigin || 'http://localhost:5173',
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
// Raw body parser MUST run before express.json() so LiveKit webhook HMAC signatures verify accurately
app.use(
  `${env.apiPrefix}/livekit/webhook`,
  express.raw({ type: ['application/webhook+json', 'application/json'], limit: '1mb' })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(deviceInfoParser);
app.use(requestLogger);

app.use(env.apiPrefix, apiLimiter);

registerRoutes(app);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
