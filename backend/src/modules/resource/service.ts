import { ResourceRepository } from './repository';
import { prisma } from '../../config/database';
import { EntityType } from '@prisma/client';
import { AppError } from '../../middleware/errorHandler';
import { HTTP_STATUS } from '../../constants/statusCodes';
import { getFileUrl } from '../../middleware/upload';

const repo = new ResourceRepository();

async function resolveTeacherId(userId: string): Promise<string | undefined> {
  const teacher = await prisma.teacherProfile.findFirst({ where: { userId }, select: { id: true } });
  return teacher?.id;
}

export class ResourceService {
  async list(query: any) {
    return repo.findAll(query);
  }

  async getById(id: string) {
    const resource = await repo.findById(id);
    if (!resource) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Resource not found');
    return this.enrichUrl(resource);
  }

  async create(data: any, file: Express.Multer.File, userId: string, ipAddress: string) {
    if (!file) throw new AppError(HTTP_STATUS.BAD_REQUEST, 'File is required');

    const teacherId = await resolveTeacherId(userId);

    const resource = await repo.create({
      subject: data.subjectId ? { connect: { id: data.subjectId } } : undefined,
      teacher: teacherId ? { connect: { id: teacherId } } : undefined,
      title: data.title,
      fileName: file.filename,
      filePath: `resources/${file.filename}`,
      fileSize: file.size,
      fileType: file.mimetype,
    });

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESOURCE_UPLOADED',
        entityType: EntityType.RESOURCE,
        entityId: resource.id,
        details: { title: resource.title, fileName: file.filename },
        ipAddress,
      },
    });

    return this.enrichUrl(resource);
  }

  async update(id: string, data: any, userId: string, ipAddress: string) {
    const existing = await repo.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Resource not found');

    const updateData: any = {};
    if (data.title) updateData.title = data.title;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.subjectId !== undefined) {
      updateData.subject = data.subjectId ? { connect: { id: data.subjectId } } : { disconnect: true };
    }

    const resource = await repo.update(id, updateData);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESOURCE_UPDATED',
        entityType: EntityType.RESOURCE,
        entityId: id,
        details: { title: resource.title },
        ipAddress,
      },
    });

    return this.enrichUrl(resource);
  }

  async delete(id: string, userId: string, ipAddress: string) {
    const existing = await repo.findById(id);
    if (!existing) throw new AppError(HTTP_STATUS.NOT_FOUND, 'Resource not found');

    await repo.softDelete(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESOURCE_DELETED',
        entityType: EntityType.RESOURCE,
        entityId: id,
        details: { title: existing.title },
        ipAddress,
      },
    });
  }

  async restore(id: string, userId: string, ipAddress: string) {
    const resource = await repo.restore(id);

    await prisma.activityLog.create({
      data: {
        userId,
        action: 'RESOURCE_RESTORED',
        entityType: EntityType.RESOURCE,
        entityId: id,
        details: { title: resource.title },
        ipAddress,
      },
    });

    return this.enrichUrl(resource);
  }

  private enrichUrl(resource: any) {
    return {
      ...resource,
      fileUrl: getFileUrl('resources', resource.fileName),
    };
  }
}
