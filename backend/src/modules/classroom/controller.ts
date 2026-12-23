import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { classroomService } from './service';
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

export class ClassroomController {
  status(_req: Request, res: Response) {
    res.json(successResponse(classroomService.getStatus(), 'Classroom status fetched'));
  }

  async listRooms(req: Request, res: Response, next: NextFunction) {
    try {
      const rooms = await classroomService.listActiveRooms(requireAuthUser(req));
      res.json(successResponse(rooms, 'Active classroom rooms fetched'));
    } catch (e) {
      next(e);
    }
  }

  async listParticipants(req: Request, res: Response, next: NextFunction) {
    try {
      const participants = await classroomService.listRoomParticipants(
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
      const result = await classroomService.createJoinToken(req.params.id, requireAuthUser(req));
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
      const result = await classroomService.setParticipantPublishPermission(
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
      const result = await classroomService.muteAllStudents(req.params.id, requireAuthUser(req));
      res.json(successResponse(result, 'All student speakers muted'));
    } catch (e) {
      next(e);
    }
  }

  async kickParticipant(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await classroomService.kickParticipant(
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
      const result = await classroomService.createDiagnosticToken(requireAuthUser(req));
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
      const result = await classroomService.cleanupDiagnosticRoom(parsed.data.roomName, user);
      res.json(successResponse(result, 'Diagnostic room cleaned up'));
    } catch (e) {
      next(e);
    }
  }
}
