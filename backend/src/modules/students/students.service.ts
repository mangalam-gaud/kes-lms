import { prisma } from '../../config/database';
import { StudentRepository } from './students.repository';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { logger } from '../../utils/logger';
import { hashPassword } from '../../utils/password';
import { env } from '../../config/env';
import { EVENTS, eventBus } from '../../events';
import {
  CreateStudentInput,
  UpdateStudentInput,
  StudentQueryInput,
} from './students.validator';
import * as XLSX from 'xlsx';
import { EntityType } from '@prisma/client';

export class StudentService {
  private repository = new StudentRepository();

  async list(query: StudentQueryInput, userRole?: string) {
    const includeDeleted = !!(query.includeDeleted && userRole === 'ADMIN');
    return this.repository.findAll({ ...query, includeDeleted });
  }

  async getById(id: string) {
    const student = await this.repository.findById(id);
    if (!student) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Student not found');
    }
    return student;
  }

  async create(data: CreateStudentInput, userId: string, ipAddress?: string) {
    const existingStudent = await this.repository.findByStudentId(data.studentId);
    if (existingStudent) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Student ID already exists');
    }

    const existingUser = await this.repository.findByEmail(data.email);
    if (existingUser) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Email already in use');
    }

    if (data.batchId) {
      const batch = await prisma.batch.findUnique({ where: { id: data.batchId } });
      if (!batch) {
        throw new AppError(HTTP_STATUS.NOT_FOUND, 'Batch not found');
      }

      if (!data.rollNumber) {
        throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Roll number is required when batch is selected');
      }

      const existingRoll = await prisma.batchStudent.findUnique({
        where: { batchId_rollNumber: { batchId: data.batchId, rollNumber: data.rollNumber } },
      });
      if (existingRoll) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Roll number already exists in this batch');
      }
    }

    if (data.departmentId) {
      const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
      if (!dept) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }

    if (data.courseId) {
      const course = await prisma.course.findUnique({ where: { id: data.courseId } });
      if (!course) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Course not found');
    }

    if (data.currentSemesterId) {
      const sem = await prisma.semester.findUnique({ where: { id: data.currentSemesterId } });
      if (!sem) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Semester not found');
    }

    const passwordHash = await hashPassword(env.defaultStudentPassword);
    const role = await prisma.role.findUnique({ where: { name: 'STUDENT' } });
    if (!role) {
      throw new AppError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Student role not found');
    }

    const result = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: data.studentId,
          email: data.email,
          passwordHash,
          mustChangePassword: true,
          roleId: role.id,
        },
      });

      const student = await tx.studentProfile.create({
        data: {
          userId: user.id,
          studentId: data.studentId,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone || null,
          gender: data.gender || null,
          dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
          departmentId: data.departmentId || null,
          courseId: data.courseId || null,
          currentSemesterId: data.currentSemesterId || null,
        },
        include: {
          user: { select: { id: true, email: true, username: true } },
          department: true,
          course: true,
          currentSemester: true,
        },
      });

      if (data.batchId && data.rollNumber) {
        await tx.batchStudent.create({
          data: {
            batchId: data.batchId,
            studentId: student.id,
            rollNumber: data.rollNumber,
          },
        });
      }

      return student;
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'CREATE',
        entityType: EntityType.STUDENT,
        entityId: result.id,
        ipAddress,
        details: { studentId: result.studentId, name: `${result.firstName} ${result.lastName}` },
      },
    });

    eventBus.emit(EVENTS.STUDENT_CREATED, {
      studentId: result.id,
      email: data.email,
      name: `${result.firstName} ${result.lastName}`,
    });

    logger.info(`Student created: ${result.studentId}`, { studentId: result.id, userId });

    return result;
  }

  async update(id: string, data: UpdateStudentInput, userId: string, ipAddress?: string) {
    const student = await this.repository.findById(id);
    if (!student) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Student not found');
    }

    if (data.email && data.email !== student.user?.email) {
      const existingUser = await this.repository.findByEmail(data.email);
      if (existingUser && existingUser.id !== student.userId) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Email already in use');
      }
    }

    if (data.departmentId) {
      const dept = await prisma.department.findUnique({ where: { id: data.departmentId } });
      if (!dept) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }

    if (data.courseId) {
      const course = await prisma.course.findUnique({ where: { id: data.courseId } });
      if (!course) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Course not found');
    }

    if (data.currentSemesterId) {
      const sem = await prisma.semester.findUnique({ where: { id: data.currentSemesterId } });
      if (!sem) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Semester not found');
    }

    const updateData: Record<string, any> = {};
    if (data.firstName !== undefined) updateData.firstName = data.firstName;
    if (data.lastName !== undefined) updateData.lastName = data.lastName;
    if (data.phone !== undefined) updateData.phone = data.phone;
    if (data.gender !== undefined) updateData.gender = data.gender;
    if (data.dateOfBirth !== undefined) updateData.dateOfBirth = data.dateOfBirth ? new Date(data.dateOfBirth) : null;
    if (data.departmentId !== undefined) updateData.departmentId = data.departmentId;
    if (data.courseId !== undefined) updateData.courseId = data.courseId;
    if (data.currentSemesterId !== undefined) updateData.currentSemesterId = data.currentSemesterId;

    if (data.email && student.user) {
      await prisma.user.update({
        where: { id: student.userId },
        data: { email: data.email },
      });
    }

    const updated = await this.repository.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'UPDATE',
        entityType: EntityType.STUDENT,
        entityId: id,
        ipAddress,
        details: { studentId: student.studentId },
      },
    });

    logger.info(`Student updated: ${student.studentId}`, { studentId: id, userId });

    return updated;
  }

  async delete(id: string, userId: string, ipAddress?: string) {
    const student = await this.repository.findById(id);
    if (!student) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Student not found');
    }

    await this.repository.softDelete(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'DELETE',
        entityType: EntityType.STUDENT,
        entityId: id,
        ipAddress,
        details: { studentId: student.studentId },
      },
    });

    logger.info(`Student deleted: ${student.studentId}`, { studentId: id, userId });
  }

  async restore(id: string, userId: string, ipAddress?: string) {
    const student = await prisma.studentProfile.findUnique({ where: { id } });
    if (!student || !student.deletedAt) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Deleted student not found');
    }

    const restored = await this.repository.restore(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESTORE',
        entityType: EntityType.STUDENT,
        entityId: id,
        ipAddress,
        details: { studentId: student.studentId },
      },
    });

    logger.info(`Student restored: ${student.studentId}`, { studentId: id, userId });

    return restored;
  }

  async importStudents(
    file: Express.Multer.File,
    preview: boolean,
    userId: string,
    ipAddress?: string
  ) {
    const workbook = XLSX.read(file.buffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, string>>(sheet);

    if (rows.length === 0) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Excel file is empty');
    }

    const requiredColumns = ['studentId', 'firstName', 'lastName', 'email'];
    const headers = Object.keys(rows[0]);
    const missingHeaders = requiredColumns.filter((col) => !headers.includes(col));
    if (missingHeaders.length > 0) {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        `Missing required columns: ${missingHeaders.join(', ')}`
      );
    }

    const validRows: CreateStudentInput[] = [];
    const invalidRows: { row: number; errors: string[] }[] = [];

    const existingStudentIds = new Set(
      (await prisma.studentProfile.findMany({ select: { studentId: true } })).map(
        (s) => s.studentId
      )
    );
    const existingEmails = new Set(
      (
        await prisma.user.findMany({
          where: { email: { not: null } },
          select: { email: true },
        })
      )
        .map((u) => u.email)
        .filter(Boolean) as string[]
    );

    const seenStudentIds = new Set<string>();
    const seenEmails = new Set<string>();

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowErrors: string[] = [];

      const studentId = row.studentId?.trim();
      const firstName = row.firstName?.trim();
      const lastName = row.lastName?.trim();
      const email = row.email?.trim();
      const phone = row.phone?.trim();
      const gender = row.gender?.trim().toUpperCase();
      const dateOfBirthStr = row.dateOfBirth?.trim();

      if (!studentId) rowErrors.push('Student ID is required');
      if (!firstName) rowErrors.push('First name is required');
      if (!lastName) rowErrors.push('Last name is required');

      if (!email) {
        rowErrors.push('Email is required');
      } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        rowErrors.push('Invalid email format');
      }

      if (phone && !/^\d{10}$/.test(phone)) {
        rowErrors.push('Phone must be exactly 10 digits');
      }

      if (gender && !['MALE', 'FEMALE', 'OTHER'].includes(gender)) {
        rowErrors.push('Gender must be MALE, FEMALE, or OTHER');
      }

      if (dateOfBirthStr && isNaN(Date.parse(dateOfBirthStr))) {
        rowErrors.push('Invalid date format for dateOfBirth');
      }

      if (studentId && existingStudentIds.has(studentId)) {
        rowErrors.push('Student ID already exists in the system');
      }
      if (studentId && seenStudentIds.has(studentId)) {
        rowErrors.push('Duplicate Student ID in the file');
      }
      if (email && existingEmails.has(email)) {
        rowErrors.push('Email already in use');
      }
      if (email && seenEmails.has(email)) {
        rowErrors.push('Duplicate email in the file');
      }

      if (studentId) seenStudentIds.add(studentId);
      if (email) seenEmails.add(email);

      if (rowErrors.length > 0) {
        invalidRows.push({ row: i + 2, errors: rowErrors });
      } else {
        validRows.push({
          studentId: studentId!,
          firstName: firstName!,
          lastName: lastName!,
          email: email!,
          phone: phone || null,
          gender: (gender || null) as any,
          dateOfBirth: dateOfBirthStr || null,
        });
      }
    }

    if (preview) {
      return {
        preview: true,
        totalRows: rows.length,
        validCount: validRows.length,
        invalidCount: invalidRows.length,
        invalidRows,
        validRows: validRows.slice(0, 5),
      };
    }

    if (validRows.length === 0) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'No valid rows to import');
    }

    const passwordHash = await hashPassword(env.defaultStudentPassword);
    const role = await prisma.role.findUnique({ where: { name: 'STUDENT' } });
    if (!role) {
      throw new AppError(HTTP_STATUS.INTERNAL_SERVER_ERROR, 'Student role not found');
    }

    const created = await prisma.$transaction(async (tx) => {
      const results: any[] = [];
      for (const row of validRows) {
        const user = await tx.user.create({
          data: {
            username: row.studentId,
            email: row.email,
            passwordHash,
            mustChangePassword: true,
            roleId: role.id,
          },
        });

        const student = await tx.studentProfile.create({
          data: {
            userId: user.id,
            studentId: row.studentId,
            firstName: row.firstName,
            lastName: row.lastName,
            phone: row.phone || null,
            gender: row.gender || null,
            dateOfBirth: row.dateOfBirth ? new Date(row.dateOfBirth) : null,
          },
        });

        results.push(student);
      }
      return results;
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'IMPORT',
        entityType: EntityType.STUDENT,
        ipAddress,
        details: {
          importedCount: created.length,
          totalRows: rows.length,
          validCount: validRows.length,
          invalidCount: invalidRows.length,
        },
      },
    });

    logger.info(`Students imported: ${created.length}`, { userId });

    return {
      imported: created.length,
      totalRows: rows.length,
      validCount: validRows.length,
      invalidCount: invalidRows.length,
    };
  }

  async exportStudents(query: StudentQueryInput, format: string, userRole?: string) {
    const includeDeleted = !!(query.includeDeleted && userRole === 'ADMIN');
    const result = await this.repository.findAll({ ...query, includeDeleted, limit: 10000 });
    const students = result.data;

    const rows = students.map((s) => {
      const user = s.user as { email?: string } | null;
      const dept = s.department as { name?: string } | null;
      const course = s.course as { name?: string } | null;
      const semester = s.currentSemester as { name?: string } | null;

      return {
        'Student ID': s.studentId,
        'First Name': s.firstName,
        'Last Name': s.lastName,
        Email: user?.email || '',
        Phone: s.phone || '',
        Gender: s.gender || '',
        'Date of Birth': s.dateOfBirth
          ? new Date(s.dateOfBirth).toISOString().split('T')[0]
          : '',
        Department: dept?.name || '',
        Course: course?.name || '',
        'Current Semester': semester?.name || '',
        Status: s.status,
      };
    });

    if (format === 'excel') {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(rows);
      XLSX.utils.book_append_sheet(wb, ws, 'Students');
      const buffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
      return {
        data: buffer,
        contentType:
          'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        filename: 'students.xlsx',
      };
    }

    const headers = Object.keys(rows[0]);
    const csvRows = [
      headers.join(','),
      ...rows.map((r) =>
        headers
          .map((h) => `"${String((r as Record<string, string>)[h] || '').replace(/"/g, '""')}"`)
          .join(',')
      ),
    ];
    const csv = csvRows.join('\r\n');

    return { data: csv, contentType: 'text/csv', filename: 'students.csv' };
  }
}
