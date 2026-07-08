import { DepartmentRepository } from './departments.repository';
import { prisma } from '../../config/database';
import { CreateDepartmentInput, UpdateDepartmentInput } from './departments.validator';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';

export class DepartmentService {
  private repository = new DepartmentRepository();

  async findAll(query: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    return this.repository.findAll(query);
  }

  async findById(id: string) {
    const department = await this.repository.findById(id);
    if (!department) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }
    return department;
  }

  async create(data: CreateDepartmentInput, userId?: string, ipAddress?: string) {
    const existing = await this.repository.findByCode(data.code);
    if (existing) {
      throw new AppError(HTTP_STATUS.CONFLICT, 'Department code already exists');
    }

    const department = await this.repository.create(data);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'DEPARTMENT_CREATED',
        entityId: department.id,
        ipAddress,
        details: { data },
      },
    });

    return department;
  }

  async update(id: string, data: UpdateDepartmentInput, userId?: string, ipAddress?: string) {
    const department = await this.repository.findById(id);
    if (!department) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }

    if (data.code && data.code !== department.code) {
      const existing = await this.repository.findByCode(data.code);
      if (existing) {
        throw new AppError(HTTP_STATUS.CONFLICT, 'Department code already exists');
      }
    }

    const updated = await this.repository.update(id, data);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'DEPARTMENT_UPDATED',
        entityId: id,
        ipAddress,
        details: { changes: data },
      },
    });

    return updated;
  }

  async delete(id: string, userId?: string, ipAddress?: string) {
    const department = await this.repository.findById(id);
    if (!department) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }

    const courseCount = await prisma.course.count({
      where: { departmentId: id, deletedAt: null },
    });
    if (courseCount > 0) {
      throw new AppError(
        HTTP_STATUS.BAD_REQUEST,
        `Cannot delete department: ${courseCount} course(s) are linked to it`
      );
    }

    await this.repository.softDelete(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'DEPARTMENT_DELETED',
        entityId: id,
        ipAddress,
      },
    });
  }

  async restore(id: string, userId?: string, ipAddress?: string) {
    const department = await this.delegateFindByIdIncludeDeleted(id);
    if (!department) {
      throw new AppError(HTTP_STATUS.NOT_FOUND, 'Department not found');
    }
    if (!department.deletedAt) {
      throw new AppError(HTTP_STATUS.BAD_REQUEST, 'Department is not deleted');
    }

    const restored = await this.repository.restore(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'DEPARTMENT_RESTORED',
        entityId: id,
        ipAddress,
      },
    });

    return restored;
  }

  private async delegateFindByIdIncludeDeleted(id: string) {
    return prisma.department.findUnique({
      where: { id },
      include: { institute: true },
    });
  }
}
