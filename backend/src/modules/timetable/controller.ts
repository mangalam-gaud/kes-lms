import { Request, Response, NextFunction } from 'express';
import { prisma } from '../../config/database';
import { TimetableService } from './service';
import { successResponse } from '../../dto/response.dto';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { AppError } from '../../middleware/errorHandler';

const timetableService = new TimetableService();

async function getStudentBatchId(userId: string): Promise<string> {
  const student = await prisma.studentProfile.findFirst({
    where: { userId, deletedAt: null },
    select: { id: true },
  });
  if (!student) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Student profile not found');

  const batch = await prisma.batchStudent.findFirst({
    where: { studentId: student.id, leftAt: null, status: 'ACTIVE' },
    select: { batchId: true },
  });
  if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Student not assigned to any batch');
  return batch.batchId;
}

export class TimetableController {
  async list(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await timetableService.list(req.query as any);
      res.json(successResponse(result.data, 'Timetable entries fetched', result.meta));
    } catch (e) { next(e); }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await timetableService.getById(req.params.id)));
    } catch (e) { next(e); }
  }

  async create(req: Request, res: Response, next: NextFunction) {
    try {
      const entry = await timetableService.create(req.body, req.user!.id, req.ip);
      res.status(HTTP_STATUS.CREATED).json(successResponse(entry, 'Timetable entry created'));
    } catch (e) { next(e); }
  }

  async update(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(successResponse(await timetableService.update(req.params.id, req.body, req.user!.id, req.ip), 'Timetable entry updated'));
    } catch (e) { next(e); }
  }

  async delete(req: Request, res: Response, next: NextFunction) {
    try {
      await timetableService.delete(req.params.id, req.user!.id, req.ip);
      res.json(successResponse(null, 'Timetable entry deleted'));
    } catch (e) { next(e); }
  }

  async reschedule(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await timetableService.reschedule(req.params.id, req.body, req.user!.id, req.ip);
      res.json(successResponse(result, 'Timetable rescheduled'));
    } catch (e) { next(e); }
  }

  async cancel(req: Request, res: Response, next: NextFunction) {
    try {
      if (!req.body.reason) throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Reason is required');
      const result = await timetableService.cancel(req.params.id, req.body.reason, req.user!.id, req.ip);
      res.json(successResponse(result, 'Timetable entry cancelled'));
    } catch (e) { next(e); }
  }

  async getByBatchAndDay(req: Request, res: Response, next: NextFunction) {
    try {
      const dayOfWeek = parseInt(req.query.dayOfWeek as string);
      const entries = await timetableService.getByBatchAndDay(req.params.batchId, dayOfWeek);
      res.json(successResponse(entries));
    } catch (e) { next(e); }
  }

  async getTeacherTimetable(req: Request, res: Response, next: NextFunction) {
    try {
      const entries = await timetableService.getTeacherTimetable(req.user!.id);
      res.json(successResponse(entries));
    } catch (e) { next(e); }
  }

  async getStudentTimetable(req: Request, res: Response, next: NextFunction) {
    try {
      const batchId = await getStudentBatchId(req.user!.id);
      const entries = await timetableService.getStudentTimetable(batchId);
      res.json(successResponse(entries));
    } catch (e) { next(e); }
  }
}
