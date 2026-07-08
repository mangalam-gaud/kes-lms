import { Request, Response, NextFunction } from 'express';
import { DownloadService } from './service';

const service = new DownloadService();

export class DownloadController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await service.list(req.query);
      res.json({ success: true, ...result });
    } catch (err) { next(err); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const download = await service.getById(req.params.id, req.user!.id);
      res.json({ success: true, data: download });
    } catch (err) { next(err); }
  }

  async myDownloads(req: Request, res: Response, next: NextFunction) {
    try {
      const downloads = await service.getMyDownloads(req.user!.id);
      res.json({ success: true, data: downloads });
    } catch (err) { next(err); }
  }

  async logDownload(req: Request, res: Response, next: NextFunction) {
    try {
      const download = await service.logDownload(req.user!.id, req.body);
      res.status(201).json({ success: true, data: download });
    } catch (err) { next(err); }
  }

  async deleteDownload(req: Request, res: Response, next: NextFunction) {
    try {
      await service.deleteDownload(req.user!.id, req.params.id);
      res.json({ success: true, message: 'Download deleted' });
    } catch (err) { next(err); }
  }
}
