import { Request, Response, NextFunction } from 'express';
import { ResourceService } from './service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import path from 'path';
import fs from 'fs';
import { env } from '../../config/env';

const resourceService = new ResourceService();

function getIp(req: Request): string {
  return (req.ip || req.socket?.remoteAddress || '0.0.0.0') as string;
}

export class ResourceController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const query = { ...req.query };
      if (req.user?.role === 'TEACHER') {
        query.teacherId = (req.user as any)?.teacherId;
      }
      const result = await resourceService.list(query);
      res.json(successResponse(result.data, 'Resources fetched', result.meta));
    } catch (e) { next(e); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await resourceService.getById(req.params.id)));
    } catch (e) { next(e); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.file) {
        res.status(HTTP_STATUS.BAD_REQUEST).json({ success: false, message: 'File is required' });
        return;
      }
      const resource = await resourceService.create(req.body, req.file, req.user!.id, getIp(req));
      res.status(HTTP_STATUS.CREATED).json(successResponse(resource, 'Resource created'));
    } catch (e) { next(e); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await resourceService.update(req.params.id, req.body, req.user!.id, getIp(req)), 'Resource updated'));
    } catch (e) { next(e); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await resourceService.delete(req.params.id, req.user!.id, getIp(req));
      res.json(successResponse(null, 'Resource deleted'));
    } catch (e) { next(e); }
  }

  async restore(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await resourceService.restore(req.params.id, req.user!.id, getIp(req)), 'Resource restored'));
    } catch (e) { next(e); }
  }

  async download(req: Request, res: Response, next: NextFunction) {
    try {
      const resource = await resourceService.getById(req.params.id);
      const filePath = path.join(env.uploadPath, 'resources', resource.fileName);

      if (!fs.existsSync(filePath)) {
        res.status(HTTP_STATUS.NOT_FOUND).json({ success: false, message: 'File not found' });
        return;
      }

      res.download(filePath, resource.fileName);
    } catch (e) { next(e); }
  }
}
