import fs from 'fs';
import path from 'path';
import { env } from '../../config/env';
import { UploadCategory } from '../../middleware/upload';

export interface FileEntry {
  fileName: string;
  filePath: string;
  fileSize: number;
  modifiedAt: Date;
}

export class UploadRepository {
  listFiles(category: UploadCategory, page = 1, limit = 20): { data: FileEntry[]; total: number } {
    const dirPath = path.join(env.uploadPath, category);
    if (!fs.existsSync(dirPath)) {
      return { data: [], total: 0 };
    }

    const files = fs.readdirSync(dirPath)
      .filter((f) => fs.statSync(path.join(dirPath, f)).isFile())
      .map((f) => {
        const stat = fs.statSync(path.join(dirPath, f));
        return {
          fileName: f,
          filePath: path.join(category, f),
          fileSize: stat.size,
          modifiedAt: stat.mtime,
        };
      })
      .sort((a, b) => b.modifiedAt.getTime() - a.modifiedAt.getTime());

    const total = files.length;
    const skip = (page - 1) * limit;
    const paged = files.slice(skip, skip + limit);

    return { data: paged, total };
  }

  deleteFile(category: UploadCategory, fileName: string): boolean {
    const filePath = path.join(env.uploadPath, category, fileName);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
      return true;
    }
    return false;
  }

  getFilePath(category: UploadCategory, fileName: string): string | null {
    const filePath = path.join(env.uploadPath, category, fileName);
    if (fs.existsSync(filePath)) {
      return filePath;
    }
    return null;
  }
}
