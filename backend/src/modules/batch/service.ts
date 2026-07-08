import { prisma } from '../../config/database';
import { BatchRepository } from './repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { CreateBatchInput, UpdateBatchInput, BatchQueryInput } from './validators';
import * as XLSX from 'xlsx';
import { EntityType } from '@prisma/client';

export class BatchService {
  private repository = new BatchRepository();

  async list(query: BatchQueryInput, userRole?: string) {
    const includeDeleted = !!(query.includeDeleted && userRole === 'ADMIN');
    return this.repository.findAll({ ...query, includeDeleted });
  }

  async getById(id: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    return batch;
  }

  async create(data: CreateBatchInput, userId: string, ipAddress?: string) {
    const existing = await this.repository.findByCode(data.code);
    if (existing) throw new AppError(HTTP_STATUS.CONFLICT, 'Batch code already exists');

    if (data.courseId) {
      const course = await prisma.course.findUnique({ where: { id: data.courseId } });
      if (!course) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Course not found');
    }
    if (data.semesterId) {
      const sem = await prisma.semester.findUnique({ where: { id: data.semesterId } });
      if (!sem) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Semester not found');
    }

    const batch = await this.repository.create({
      name: data.name,
      code: data.code,
      description: data.description || null,
      course: data.courseId ? { connect: { id: data.courseId } } : undefined,
      semester: data.semesterId ? { connect: { id: data.semesterId } } : undefined,
      startDate: data.startDate ? new Date(data.startDate) : null,
      endDate: data.endDate ? new Date(data.endDate) : null,
      status: (data.status as any) || 'UPCOMING',
    });

    await prisma.activityLog.create({
      data: {
        userId, action: 'CREATE', entityType: EntityType.BATCH, entityId: batch.id,
        ipAddress, details: { code: batch.code, name: batch.name },
      },
    });

    logger.info(`Batch created: ${batch.code}`, { batchId: batch.id, userId });
    return batch;
  }

  async update(id: string, data: UpdateBatchInput, userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');

    if (data.code && data.code !== batch.code) {
      const existing = await this.repository.findByCode(data.code);
      if (existing) throw new AppError(HTTP_STATUS.CONFLICT, 'Batch code already exists');
    }

    const updateData: Record<string, any> = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.code !== undefined) updateData.code = data.code;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.courseId !== undefined) updateData.courseId = data.courseId;
    if (data.semesterId !== undefined) updateData.semesterId = data.semesterId;
    if (data.startDate !== undefined) updateData.startDate = data.startDate ? new Date(data.startDate) : null;
    if (data.endDate !== undefined) updateData.endDate = data.endDate ? new Date(data.endDate) : null;
    if (data.status !== undefined) updateData.status = data.status;

    const updated = await this.repository.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId, action: 'UPDATE', entityType: EntityType.BATCH, entityId: id,
        ipAddress, details: { code: batch.code },
      },
    });

    logger.info(`Batch updated: ${batch.code}`, { batchId: id, userId });
    return updated;
  }

  async delete(id: string, userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    await this.repository.softDelete(id);
    await prisma.activityLog.create({
      data: {
        userId, action: 'DELETE', entityType: EntityType.BATCH, entityId: id,
        ipAddress, details: { code: batch.code },
      },
    });
    logger.info(`Batch deleted: ${batch.code}`, { batchId: id, userId });
  }

  async restore(id: string, userId: string, ipAddress?: string) {
    const batch = await this.repository.findByIdIncludeDeleted(id);
    if (!batch || !batch.deletedAt) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Deleted batch not found');
    const restored = await this.repository.restore(id);
    await prisma.activityLog.create({
      data: {
        userId, action: 'RESTORE', entityType: EntityType.BATCH, entityId: id,
        ipAddress, details: { code: batch.code },
      },
    });
    return restored;
  }

  async assignStudents(id: string, studentIds: string[], userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');

    const results: any[] = [];
    const errors: { studentId: string; error: string }[] = [];

    for (const studentId of studentIds) {
      const student = await prisma.studentProfile.findUnique({ where: { id: studentId } });
      if (!student || student.deletedAt) {
        errors.push({ studentId, error: 'Student not found' });
        continue;
      }
      if (student.status !== 'ACTIVE') {
        errors.push({ studentId, error: 'Student is not active' });
        continue;
      }

      const activeBatch = await this.repository.getStudentActiveBatch(studentId);
      if (activeBatch) {
        errors.push({ studentId, error: 'Student already assigned to an active batch' });
        continue;
      }

      const existing = await prisma.batchStudent.findUnique({
        where: { batchId_studentId: { batchId: id, studentId } },
      });
      if (existing) {
        errors.push({ studentId, error: 'Student already in this batch' });
        continue;
      }

      try {
        const result = await this.repository.assignStudent(id, studentId, `${student.studentId}-${id.slice(0, 8)}`);
        results.push(result);
      } catch (err: any) {
        errors.push({ studentId, error: err.message });
      }
    }

    await prisma.activityLog.create({
      data: {
        userId, action: 'STUDENTS_ASSIGNED', entityType: EntityType.BATCH, entityId: id,
        ipAddress, details: { batchCode: batch.code, assigned: results.length, failed: errors.length },
      },
    });

    return { assigned: results.length, failed: errors.length, errors };
  }

  async assignTeachers(id: string, teacherIds: string[], userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');

    const results: any[] = [];
    const errors: { teacherId: string; error: string }[] = [];

    for (const teacherId of teacherIds) {
      const teacher = await prisma.teacherProfile.findUnique({ where: { id: teacherId } });
      if (!teacher || teacher.deletedAt) {
        errors.push({ teacherId, error: 'Teacher not found' });
        continue;
      }

      const existing = await prisma.batchTeacher.findUnique({
        where: { batchId_teacherId: { batchId: id, teacherId } },
      });
      if (existing) {
        errors.push({ teacherId, error: 'Teacher already in this batch' });
        continue;
      }

      try {
        const result = await this.repository.assignTeacher(id, teacherId);
        results.push(result);
      } catch (err: any) {
        errors.push({ teacherId, error: err.message });
      }
    }

    await prisma.activityLog.create({
      data: {
        userId, action: 'TEACHERS_ASSIGNED', entityType: EntityType.BATCH, entityId: id,
        ipAddress, details: { batchCode: batch.code, assigned: results.length, failed: errors.length },
      },
    });

    return { assigned: results.length, failed: errors.length, errors };
  }

  async assignSubjects(id: string, subjectIds: string[], userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');

    const results: any[] = [];
    const errors: { subjectId: string; error: string }[] = [];

    for (const subjectId of subjectIds) {
      const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
      if (!subject) {
        errors.push({ subjectId, error: 'Subject not found' });
        continue;
      }

      if (batch.courseId && subject.courseId && subject.courseId !== batch.courseId) {
        errors.push({ subjectId, error: 'Subject does not belong to the batch course' });
        continue;
      }

      const existing = await prisma.batchSubject.findUnique({
        where: { batchId_subjectId: { batchId: id, subjectId } },
      });
      if (existing) {
        errors.push({ subjectId, error: 'Subject already assigned to this batch' });
        continue;
      }

      try {
        const result = await this.repository.assignSubject(id, subjectId);
        results.push(result);
      } catch (err: any) {
        errors.push({ subjectId, error: err.message });
      }
    }

    await prisma.activityLog.create({
      data: {
        userId, action: 'SUBJECTS_ASSIGNED', entityType: EntityType.BATCH, entityId: id,
        ipAddress, details: { batchCode: batch.code, assigned: results.length, failed: errors.length },
      },
    });

    return { assigned: results.length, failed: errors.length, errors };
  }

  async removeStudent(batchId: string, studentId: string, userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(batchId);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    await this.repository.removeStudent(batchId, studentId);
    await prisma.activityLog.create({
      data: {
        userId, action: 'STUDENT_REMOVED', entityType: EntityType.BATCH, entityId: batchId,
        ipAddress, details: { batchCode: batch.code, studentId },
      },
    });
  }

  async removeTeacher(batchId: string, teacherId: string, userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(batchId);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    await this.repository.removeTeacher(batchId, teacherId);
    await prisma.activityLog.create({
      data: {
        userId, action: 'TEACHER_REMOVED', entityType: EntityType.BATCH, entityId: batchId,
        ipAddress, details: { batchCode: batch.code, teacherId },
      },
    });
  }

  async removeSubject(batchId: string, subjectId: string, userId: string, ipAddress?: string) {
    const batch = await this.repository.findById(batchId);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    await this.repository.removeSubject(batchId, subjectId);
    await prisma.activityLog.create({
      data: {
        userId, action: 'SUBJECT_REMOVED', entityType: EntityType.BATCH, entityId: batchId,
        ipAddress, details: { batchCode: batch.code, subjectId },
      },
    });
  }

  async getAnalytics(id: string) {
    const batch = await this.repository.findById(id);
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
    return this.repository.getAnalytics(id);
  }

  async exportBatches(query: BatchQueryInput, format: string, userRole?: string) {
    const includeDeleted = !!(query.includeDeleted && userRole === 'ADMIN');
    const result = await this.repository.findAll({ ...query, includeDeleted, limit: 10000 });
    const batches = result.data;

    const rows = (batches as any[]).map((b: any) => ({
      'Batch Code': b.code,
      'Batch Name': b.name,
      Course: b.course?.name || '',
      Semester: b.semester?.name || '',
      'Start Date': b.startDate ? new Date(b.startDate).toISOString().split('T')[0] : '',
      'End Date': b.endDate ? new Date(b.endDate).toISOString().split('T')[0] : '',
      Status: b.status,
      Students: b.students?.length || 0,
      Teachers: b.teachers?.length || 0,
      Subjects: b.subjects?.length || 0,
    }));

    if (format === 'excel') {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'Batches');
      return { data: XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }), contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', filename: 'batches.xlsx' };
    }

    const headers = Object.keys(rows[0]);
    const csvRows = [
      headers.join(','),
      ...rows.map((r) => headers.map((h) => `"${String((r as Record<string, string>)[h] || '').replace(/"/g, '""')}"`).join(',')),
    ];
    return { data: csvRows.join('\r\n'), contentType: 'text/csv', filename: 'batches.csv' };
  }
}
