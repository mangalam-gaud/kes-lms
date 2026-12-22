import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { livekitService } from './service';
import { successResponse } from '../../dto/response.dto';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';

const permissionSchema = z.object({
  allowPublish: z.boolean(),
});

const cleanupSchema = z.object({
  roomName: z.string().min(1).max(64),
});

function requireAuthUser(req: Request) {
  const user = req.user;
  if (!user) {
    throw new AppError(HTTP_STATUS.UNAUTHORIZED, 'Authentication required');
  }
  return { id: user.id, role: user.role };
}

export class LiveKitController {
  status(_req: Request, res: Response) {
    res.json(successResponse(livekitService.getStatus(), 'LiveKit status fetched'));
  }

  async listRooms(req: Request, res: Response, next: NextFunction) {
    try {
      const rooms = await livekitService.listActiveRooms(requireAuthUser(req));
      res.json(successResponse(rooms, 'Active classroom rooms fetched'));
    } catch (e) {
      next(e);
    }
  }

  async listParticipants(req: Request, res: Response, next: NextFunction) {
    try {
      const participants = await livekitService.listRoomParticipants(
        req.params.id,
        requireAuthUser(req)
      );
      res.json(successResponse(participants, 'Classroom participants fetched'));
    } catch (e) {
      next(e);
    }
  }

  async createToken(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await livekitService.createJoinToken(req.params.id, requireAuthUser(req));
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
        requireAuthUser(req)
      );
      res.json(successResponse(result, 'Participant permissions updated'));
    } catch (e) {
      next(e);
    }
  }

  async muteAllStudents(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await livekitService.muteAllStudents(req.params.id, requireAuthUser(req));
      res.json(successResponse(result, 'All student speakers muted'));
    } catch (e) {
      next(e);
    }
  }

  async kickParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await livekitService.kickParticipant(
        req.params.id,
        req.params.identity,
        requireAuthUser(req)
      );
      res.json(successResponse(result, 'Participant removed from classroom'));
    } catch (e) {
      next(e);
    }
  }

  async createDiagnosticToken(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await livekitService.createDiagnosticToken(requireAuthUser(req));
      res.json(successResponse(result, 'Diagnostic token generated'));
    } catch (e) {
      next(e);
    }
  }

  async cleanupDiagnosticRoom(req: Request, res: Response, next: NextFunction) {
    try {
      const user = requireAuthUser(req);
      const parsed = cleanupSchema.safeParse(req.body);
      if (!parsed.success) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Valid roomName is required');
      }
      const result = await livekitService.cleanupDiagnosticRoom(parsed.data.roomName, user);
      res.json(successResponse(result, 'Diagnostic room cleaned up'));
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
