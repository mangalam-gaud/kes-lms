import { Request, Response, NextFunction } from 'express';
import helmet from 'helmet';
import { env } from '../config/env';

function getConnectSources(): string[] {
  const sources = ["'self'", 'ws:', 'wss:'];
  if (env.livekitUrl) {
    try {
      const parsed = new URL(env.livekitUrl);
      if (parsed.protocol === 'wss:' || parsed.protocol === 'ws:') {
        sources.push(parsed.origin);
        sources.push(`${parsed.protocol === 'wss:' ? 'https:' : 'http:'}//${parsed.host}`);
      } else if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        sources.push(parsed.origin);
        sources.push(`${parsed.protocol === 'https:' ? 'wss:' : 'ws:'}//${parsed.host}`);
      }
    } catch {
      // Ignore invalid LIVEKIT_URL format
    }
  }
  return Array.from(new Set(sources));
}

export const securityHeaders = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      imgSrc: ["'self'", "data:", "blob:"],
      connectSrc: getConnectSources(),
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
