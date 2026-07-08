import { Request, Response, NextFunction } from 'express';
import { SystemService } from './service';
import { backupCreateSchema, restoreSchema } from './validators';

const service = new SystemService();

export class SystemController {
  async health(_req: Request, res: Response) {
    const health = await service.getHealth();
    res.status(health.status === 'ok' ? 200 : health.status === 'degraded' ? 200 : 503).json(health);
  }

  async appHealth(_req: Request, res: Response) {
    res.json(await service.getAppHealth());
  }

  async dbHealth(_req: Request, res: Response) {
    res.json(await service.getDbHealth());
  }

  async storageHealth(_req: Request, res: Response) {
    res.json(await service.getStorageHealth());
  }

  async getSystemHealth(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.getHealth());
    } catch (err) { next(err); }
  }

  async getBackups(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 20;
      res.json(await service.getBackups(page, limit));
    } catch (err) { next(err); }
  }

  async createBackup(req: Request, res: Response, next: NextFunction) {
    try {
      const { type } = backupCreateSchema.parse(req.body);
      const result = await service.createBackup(type);
      res.status(result.success ? 201 : 500).json(result);
    } catch (err) { next(err); }
  }

  async restoreBackup(req: Request, res: Response, next: NextFunction) {
    try {
      const { backupId, components } = restoreSchema.parse(req.body);
      const result = await service.restoreBackup(backupId, components);
      res.status(result.success ? 200 : 500).json(result);
    } catch (err) { next(err); }
  }

  async getDeploymentLogs(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      res.json(await service.getDeploymentLogs(page, limit));
    } catch (err) { next(err); }
  }

  async getSecurityEvents(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt(req.query.page as string) || 1;
      const limit = parseInt(req.query.limit as string) || 50;
      res.json(await service.getSecurityEvents(page, limit));
    } catch (err) { next(err); }
  }

  async getStorageInfo(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json({ data: await service.getStorageInfo() });
    } catch (err) { next(err); }
  }

  async getEnvInfo(req: Request, res: Response, next: NextFunction) {
    try {
      const showSecrets = req.query.secrets === 'true';
      res.json({ data: service.getEnvInfo(showSecrets) });
    } catch (err) { next(err); }
  }
}
