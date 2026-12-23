import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: ["'self'", 'ws:', 'wss:'],
      mediaSrc: ["'self'", "blob:"],
      frameAncestors: ["'none'"],
      formAction: ["'self'"],
      upgradeInsecureRequests: [],
    },
  },
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
});

export function deviceInfoParser(req: Request, _res: Response, next: NextFunction): void {
  const deviceId = req.headers['x-device-id'] as string | undefined;
  const deviceName = req.headers['x-device-name'] as string | undefined;

  req.deviceInfo = {
    deviceId: deviceId || undefined,
    name: deviceName || undefined,
  };

  next();
}
