import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuidv4 } from 'uuid';
import { env } from '../config/env';
const MIME_TO_EXT: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/gif': '.gif',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': '.xlsx',
  'application/vnd.ms-excel': '.xls',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
  'video/mp4': '.mp4',
  'video/webm': '.webm',
  'video/x-msvideo': '.avi',
  'video/quicktime': '.mov',
  'audio/mp3': '.mp3',
  'audio/mpeg': '.mp3',
  'audio/wav': '.wav',
  'audio/ogg': '.ogg',
  'text/plain': '.txt',
  'text/csv': '.csv',
  'application/zip': '.zip',
  'application/x-zip-compressed': '.zip',
  'application/json': '.json',
};

function safeExtension(mimetype: string): string {
  return MIME_TO_EXT[mimetype] || '';
}

const allowedMimeTypes = Object.keys(MIME_TO_EXT);

const videoMimeTypes = ['video/mp4', 'video/webm', 'video/x-msvideo', 'video/quicktime'];
const imageMimeTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
const documentMimeTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain', 'text/csv'];

export type UploadCategory = 'profile-images' | 'assignments' | 'resources' | 'recordings' | 'reports' | 'ai-documents';

function ensureDir(dir: string): void {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function getStorage(category: UploadCategory) {
  return multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = path.join(env.uploadPath, category);
      ensureDir(dir);
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      const ext = safeExtension(file.mimetype);
      cb(null, `${uuidv4()}${ext}`);
    },
  });
}

export function getUploadMiddleware(category: UploadCategory, allowedTypes?: string[], maxSize?: number) {
  const types = allowedTypes || allowedMimeTypes;
  return multer({
    storage: getStorage(category),
    fileFilter: (_req, file, cb) => {
      if (types.includes(file.mimetype)) {
        cb(null, true);
      } else {
        cb(new Error(`File type ${file.mimetype} is not allowed for ${category}`));
      }
    },
    limits: { fileSize: maxSize || env.maxFileSize },
  });
}

export const generalUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => {
      const dir = env.uploadPath;
      ensureDir(dir);
      cb(null, dir);
    },
    filename: (_req, file, cb) => {
      const ext = safeExtension(file.mimetype);
      cb(null, `${uuidv4()}${ext}`);
    },
  }),
  fileFilter: (_req, file, cb) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`File type ${file.mimetype} is not allowed`));
    }
  },
  limits: { fileSize: env.maxFileSize },
});

export const recordingUpload = getUploadMiddleware('recordings', videoMimeTypes, env.maxFileSize);
export const resourceUpload = getUploadMiddleware('resources', [...documentMimeTypes, ...imageMimeTypes, ...videoMimeTypes], env.maxFileSize);
export const imageUpload = getUploadMiddleware('profile-images', imageMimeTypes, 5 * 1024 * 1024);

export function getFileUrl(category: UploadCategory, filename: string): string {
  return `/uploads/${category}/${filename}`;
}

export function getFilePath(category: UploadCategory, filename: string): string {
  return path.join(env.uploadPath, category, path.basename(filename));
}

export function deleteFile(category: UploadCategory, filename: string): void {
  const filepath = getFilePath(category, filename);
  if (fs.existsSync(filepath)) {
    fs.unlinkSync(filepath);
  }
}
