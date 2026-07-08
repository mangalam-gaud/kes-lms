import { prisma } from '../../config/database';
import { TeacherRepository } from './repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { hashPassword } from '../../utils/password';
import { env } from '../../config/env';
import { EVENTS, eventBus } from '../../events';
import {
  CreateTeacherInput,
  UpdateTeacherInput,
  TeacherQueryInput,
  AssignSubjectInput,
  AssignBatchInput,
} from './validators';
import * as XLSX from 'xlsx';
import { EntityType } from '@prisma/client';

export class TeacherService {
  private repository = new TeacherRepository();

  async list(query: TeacherQueryInput, userRole?: string) {
    const includeDeleted = !!(query.includeDeleted && userRole === 'ADMIN');
    return this.repository.findAll({ ...query, includeDeleted });
  }

  async getById(id: string) {
    const teacher = await this.repository.findById(id);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');
    return teacher;
  }

  async create(data: CreateTeacherInput, userId: string, ipAddress?: string) {
    const existing = await this.repository.findByTeacherId(data.teacherId);
    if (existing) throw new AppError(HTTP_STATUS.CONFLICT, 'Teacher ID already exists');

    const existingUser = await this.repository.findByEmail(data.email);
    if (existingUser) throw new AppError(HTTP_STATUS.CONFLICT, 'Email already in use');

    if (data.departmentId) {
      const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
      if (!dept) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }

    const passwordHash = await hashPassword(env.defaultTeacherPassword || 'teacher');
    const role = await prisma.role.findUnique({ where: { name: 'TEACHER' } });
    if (!role) throw new AppError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Teacher role not found');

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: data.teacherId,
          email: data.email,
          passwordHash,
          mustChangePassword: true,
          roleId: role.id,
        },
      });

      const teacher = await tx.teacherProfile.create({
        data: {
          userId: user.id,
          teacherId: data.teacherId,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || null,
          gender: data.gender || null,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
          qualification: data.qualification || null,
          designation: data.designation || null,
          experience: data.experience ?? null,
          departmentId: data.departmentId || null,
        },
        include: {
          user: { select: { id: true, email: true, username: true } },
          department: true,
          subjects: { include: { subject: true } },
          batches: { include: { batch: true } },
        },
      });

      return teacher;
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'CREATE',
        entityType: EntityType.TEACHER,
        entityId: result.id,
        ipAddress,
        details: { teacherId: result.teacherId, name: `${result.firstName} ${result.lastName}` },
      },
    });

    eventBus.emit(EVENTS.TEACHER_CREATED, {
      teacherId: result.id,
      email: data.email,
      name: `${result.firstName} ${result.lastName}`,
    });

    logger.info(`Teacher created: ${result.teacherId}`, { teacherId: result.id, userId });

    return result;
  }

  async update(id: string, data: UpdateTeacherInput, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(id);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    if (data.email && data.email !== teacher.user?.email) {
      const existingUser = await this.repository.findByEmail(data.email);
      if (existingUser && existingUser.id !== teacher.userId) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Email already in use');
      }
    }

    if (data.departmentId) {
      const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
      if (!dept) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }

    const updateData: Record<string, any> = {};
    if (data.firstName !== undefined) updateData.firstName = data.firstName;
    if (data.lastName !== undefined) updateData.lastName = data.lastName;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.gender !== undefined) updateData.gender = data.gender;
    if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth) : null;
    if (data.qualification !== undefined) updateData.qualification = data.qualification;
    if (data.designation !== undefined) updateData.designation = data.designation;
    if (data.experience !== undefined) updateData.experience = data.experience;
    if (data.departmentId !== undefined) updateData.departmentId = data.departmentId;
    if (data.status !== undefined) updateData.status = data.status;

    if (data.email && teacher.user) {
      await prisma.user.update({
        where: { id: teacher.userId },
        data: { email: data.email },
      });
    }

    const updated = await this.repository.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'UPDATE',
        entityType: EntityType.TEACHER,
        entityId: id,
        ipAddress,
        details: { teacherId: teacher.teacherId },
      },
    });

    logger.info(`Teacher updated: ${teacher.teacherId}`, { teacherId: id, userId: reqUserId });

    return updated;
  }

  async delete(id: string, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(id);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    await this.repository.softDelete(id);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'DELETE',
        entityType: EntityType.TEACHER,
        entityId: id,
        ipAddress,
        details: { teacherId: teacher.teacherId },
      },
    });

    logger.info(`Teacher deleted: ${teacher.teacherId}`, { teacherId: id, userId: reqUserId });
  }

  async restore(id: string, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findByIdIncludeDeleted(id);
    if (!teacher || !teacher.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Deleted teacher not found');
    }

    const restored = await this.repository.restore(id);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'RESTORE',
        entityType: EntityType.TEACHER,
        entityId: id,
        ipAddress,
        details: { teacherId: teacher.teacherId },
      },
    });

    logger.info(`Teacher restored: ${teacher.teacherId}`, { teacherId: id, userId: reqUserId });

    return restored;
  }

  async assignSubject(teacherId: string, data: AssignSubjectInput, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(teacherId);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    const subject = await prisma.subject.findUnique({ where: { id: data.subjectId } });
    if (!subject) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Subject not found');

    const existing = await prisma.teacherSubject.findUnique({
      where: { teacherId_subjectId: { teacherId, subjectId: data.subjectId } },
    });
    if (existing) throw new AppError(HTTP_STATUS.CONFLICT, 'Subject already assigned to this teacher');

    const assignment = await this.repository.assignSubject(teacherId, data.subjectId);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'SUBJECT_ASSIGNED',
        entityType: EntityType.TEACHER,
        entityId: teacherId,
        ipAddress,
        details: { teacherId: teacher.teacherId, subjectId: data.subjectId, subjectName: subject.name },
      },
    });

    logger.info(`Subject ${data.subjectId} assigned to teacher ${teacher.teacherId}`, { teacherId, userId: reqUserId });

    return assignment;
  }

  async removeSubject(teacherId: string, subjectId: string, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(teacherId);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    const existing = await prisma.teacherSubject.findUnique({
      where: { teacherId_subjectId: { teacherId, subjectId } },
    });
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Subject assignment not found');

    await this.repository.removeSubject(teacherId, subjectId);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'SUBJECT_REMOVED',
        entityType: EntityType.TEACHER,
        entityId: teacherId,
        ipAddress,
        details: { teacherId: teacher.teacherId, subjectId },
      },
    });

    logger.info(`Subject ${subjectId} removed from teacher ${teacher.teacherId}`, { teacherId, userId: reqUserId });
  }

  async assignBatch(teacherId: string, data: AssignBatchInput, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(teacherId);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    const batch = await prisma.batch.findUnique({ where: { id: data.batchId } });
    if (!batch) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');

    const existing = await prisma.batchTeacher.findUnique({
      where: { batchId_teacherId: { batchId: data.batchId, teacherId } },
    });
    if (existing) throw new AppError(HTTP_STATUS.CONFLICT, 'Batch already assigned to this teacher');

    const assignment = await this.repository.assignBatch(teacherId, data.batchId);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'BATCH_ASSIGNED',
        entityType: EntityType.TEACHER,
        entityId: teacherId,
        ipAddress,
        details: { teacherId: teacher.teacherId, batchId: data.batchId, batchName: batch.name },
      },
    });

    logger.info(`Batch ${data.batchId} assigned to teacher ${teacher.teacherId}`, { teacherId, userId: reqUserId });

    return assignment;
  }

  async removeBatch(teacherId: string, batchId: string, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(teacherId);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    const existing = await prisma.batchTeacher.findUnique({
      where: { batchId_teacherId: { batchId, teacherId } },
    });
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch assignment not found');

    await this.repository.removeBatch(teacherId, batchId);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'BATCH_REMOVED',
        entityType: EntityType.TEACHER,
        entityId: teacherId,
        ipAddress,
        details: { teacherId: teacher.teacherId, batchId },
      },
    });

    logger.info(`Batch ${batchId} removed from teacher ${teacher.teacherId}`, { teacherId, userId: reqUserId });
  }

  async updateAvailability(id: string, availability: string, reqUserId: string, ipAddress?: string) {
    const teacher = await this.repository.findById(id);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    const updated = await this.repository.updateAvailability(id, availability);

    await prisma.activityLog.create({
      data: {
        userId: reqUserId,
        action: 'AVAILABILITY_CHANGED',
        entityType: EntityType.TEACHER,
        entityId: id,
        ipAddress,
        details: { teacherId: teacher.teacherId, from: teacher.availability, to: availability },
      },
    });

    logger.info(`Teacher ${teacher.teacherId} availability changed to ${availability}`, { teacherId: id, userId: reqUserId });

    return updated;
  }

  async getProfile(userId: string) {
    const profile = await prisma.teacherProfile.findFirst({
      where: { userId, deletedAt: null },
      include: {
        department: true,
        subjects: {
          include: {
            subject: { include: { course: { select: { name: true } }, semester: { select: { name: true } } } },
          },
        },
        batches: { include: { batch: { include: { course: { select: { name: true } } } } } },
        user: { select: { id: true, email: true, username: true, lastLoginAt: true } },
      },
    });
    if (!profile) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher profile not found');
    return profile;
  }

  async getWorkload(teacherId: string) {
    const teacher = await this.repository.findById(teacherId);
    if (!teacher) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Teacher not found');

    return this.repository.getWorkload(teacherId);
  }

  async exportTeachers(query: TeacherQueryInput, format: string, userRole?: string) {
    const includeDeleted = !!(query.includeDeleted && userRole === 'ADMIN');
    const result = await this.repository.findAll({ ...query, includeDeleted, limit: 10000 });
    const teachers = result.data;

    const rows = teachers.map((t) => {
      const user = t.user as { email?: string } | null;
      const dept = t.department as { name?: string } | null;
      const subjects = t.subjects.map((s) => s.subject.name).join(', ');
      const batches = t.batches.map((b) => b.batch.name).join(', ');

      return {
        'Teacher ID': t.teacherId,
        'First Name': t.firstName,
        'Last Name': t.lastName,
        Email: user?.email || '',
        Phone: t.phone || '',
        Gender: t.gender || '',
        'Date of Birth': t.dateOfBirth ? new Date(t.dateOfBirth).toISOString().split('T')[0] : '',
        Qualification: t.qualification || '',
        Designation: t.designation || '',
        'Experience (years)': t.experience ?? '',
        Department: dept?.name || '',
        Status: t.status,
        Availability: t.availability,
        Subjects: subjects,
        Batches: batches,
      };
    });

    if (format === 'excel') {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'Teachers');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      return {
        data: buffer,
        contentType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename: 'teachers.xlsx',
      };
    }

    const headers = Object.keys(rows[0]);
    const csvRows = [
      headers.join(','),
      ...rows.map((r) =>
        headers.map((h) => `"${String((r as Record<string, string>)[h] || '').replace(/"/g, '""')}"`).join(',')
      ),
    ];
    const csv = csvRows.join('\r\n');

    return { data: csv, contentType: 'text/csv', filename: 'teachers.csv' };
  }
}
