import { Request, Response, NextFunction } from 'express';
import { prisma } from '../config/database';

const validEntityTypes = ['STUDENT', 'TEACHER', 'COURSE', 'SUBJECT', 'BATCH', 'LECTURE', 'ASSIGNMENT', 'EXAM', 'NOTICE', 'RESOURCE', 'RECORDING', 'DOWNLOAD', 'RECORDING_AUDIT', 'ATTENDANCE'] as const;

export function auditLog(action: string, entityType: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!validEntityTypes.includes(entityType as any)) return;

      await prisma.activityLog.create({
        data: {
          userId: req.user?.id,
          action,
          entityType: entityType as any,
          ipAddress: req.ip || req.socket.remoteAddress,
          userAgent: req.headers['user-agent'],
        },
      });
    } catch { /* noop */ }
    next();
  };
}
