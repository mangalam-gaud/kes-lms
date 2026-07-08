import { DownloadRepository } from './repository';
import { prisma } from '../../config/database';
import { NotFoundError } from '../../utils/errors';

const repo = new DownloadRepository();

export class DownloadService {
  async list(query: any) {
    return repo.findAll(query);
  }

  async getById(id: string, userId?: string) {
    const download = await repo.findById(id);
    if (!download) throw new NotFoundError('Download record not found');
    if (userId && download.userId !== userId) throw new NotFoundError('Download record not found');
    return download;
  }

  async getMyDownloads(userId: string) {
    return repo.findByUser(userId);
  }

  async logDownload(userId: string, data: { resourceId?: string; recordingId?: string; fileName: string; filePath: string; fileSize: number; fileType: string }) {
    const download = await repo.logDownload(userId, data);

    await prisma.activityLog.create({
      data: {
        userId,
        entityType: 'DOWNLOAD',
        action: 'DOWNLOAD_CREATED',
        details: { resourceId: data.resourceId, recordingId: data.recordingId, fileName: data.fileName, fileSize: data.fileSize },
      },
    });

    return download;
  }

  async deleteDownload(userId: string, id: string) {
    const download = await repo.findById(id);
    if (!download) throw new NotFoundError('Download record not found');
    if (download.userId !== userId) throw new NotFoundError('Download record not found');
    await repo.deleteById(id);
  }
}
