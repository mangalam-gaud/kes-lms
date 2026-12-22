import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { livekitService } from './service';
import { successResponse } from '../../dto/response.dto';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';

const permissionSchema = z.object({
  allowPublish: z.boolean(),
});

export class LiveKitController {
  status(_req: Request, res: Response) {
    res.json(successResponse(livekitService.getStatus(), 'LiveKit status fetched'));
  }

  async createToken(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await livekitService.createJoinToken(req.params.id, {
        id: req.user!.id,
        role: req.user!.role,
      });
      res.json(successResponse(result, 'Classroom token generated'));
    } catch (e) {
      next(e);
    }
  }

  async setParticipantPermission(req: Request, res: Response, next: NextFunction) {
    try {
      const parsed = permissionSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'allowPublish boolean is required');
      }
      const result = await livekitService.setParticipantPublishPermission(
        req.params.id,
        req.params.identity,
        parsed.data.allowPublish,
        { id: req.user!.id, role: req.user!.role }
      );
      res.json(successResponse(result, 'Participant permissions updated'));
    } catch (e) {
      next(e);
    }
  }

  async webhook(req: Request, res: Response, next: NextFunction) {
    try {
      const rawBody = Buffer.isBuffer(req.body)
        ? req.body.toString('utf8')
        : typeof req.body === 'string'
          ? req.body
          : '';

      if (!rawBody) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Empty webhook payload');
      }

      const authHeader = req.get('authorization');
      const result = await livekitService.handleWebhook(rawBody, authHeader);
      res.json(successResponse(result, 'Webhook processed'));
    } catch (e) {
      next(e);
    }
  }
}
