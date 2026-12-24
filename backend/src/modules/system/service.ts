import { SystemRepository } from './repository';
import { spawnSync } from 'child_process';
import crypto from 'crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, statfsSync, writeFileSync } from 'fs';
import { join, resolve, sep } from 'path';
import { env } from '../../config/env';
import { BadRequestError } from '../../utils/errors';

const repo = new SystemRepository();

const BACKUP_ROOT = resolve(env.backupPath || '/opt/kes-lms/backups');
const UPLOAD_PATH = resolve(env.uploadPath || '/opt/kes-lms/uploads');
const RESOURCE_PATH = resolve(join(process.cwd(), '..', 'resources'));
const RECORDING_PATH = resolve(env.recordingPath || '/opt/kes-lms/recordings');

function deriveBackupKey(secret: string): Buffer {
  return crypto.createHash('sha256').update(secret).digest();
}

function encryptBackupBuffer(plain: Buffer, secret: string): Buffer {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', deriveBackupKey(secret), iv);
  const encrypted = Buffer.concat([cipher.update(plain), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, encrypted]);
}

function decryptBackupBuffer(payload: Buffer, secret: string): Buffer {
  const iv = payload.subarray(0, 12);
  const tag = payload.subarray(12, 28);
  const ciphertext = payload.subarray(28);
  const decipher = crypto.createDecipheriv('aes-256-gcm', deriveBackupKey(secret), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ciphertext), decipher.final()]);
}

export class SystemService {
  async getHealth() {
    const dbHealth = await repo.getDatabaseHealth();
    const memory = process.memoryUsage();
    const uptime = process.uptime();

    let storage: { status: string; total: number; used: number; free: number; usagePercent: number };
    try {
      const targetPath = existsSync(UPLOAD_PATH) ? UPLOAD_PATH : process.cwd();
      const fsStats = statfsSync(targetPath);
      const total = Number(fsStats.blocks) * Number(fsStats.bsize);
      const free = Number(fsStats.bavail) * Number(fsStats.bsize);
      const used = Math.max(0, total - free);
      storage = {
        status: 'ok',
        total,
        used,
        free,
        usagePercent: total > 0 ? Math.round((used / total) * 100) : 0,
      };
    } catch {
      storage = { status: 'unknown', total: 0, used: 0, free: 0, usagePercent: 0 };
    }

    const overallStatus = dbHealth.status === 'ok' ? 'ok' : 'degraded';

    return {
      status: overallStatus,
      uptime: Math.floor(uptime),
      timestamp: new Date().toISOString(),
      version: '1.0.0',
      application: {
        status: 'running',
        uptime: Math.floor(uptime),
        memory: { heapUsed: memory.heapUsed, heapTotal: memory.heapTotal, rss: memory.rss },
        cpu: { loadAvg: [0, 0, 0] },
      },
      database: dbHealth,
      storage,
    };
  }

  async getAppHealth() {
    return { status: 'running', uptime: process.uptime(), pid: process.pid, nodeVersion: process.version };
  }

  async getDbHealth() {
    return repo.getDatabaseHealth();
  }

  async getStorageHealth() {
    const dirs = [BACKUP_ROOT, UPLOAD_PATH, RESOURCE_PATH, RECORDING_PATH].filter(d => existsSync(d));
    const storageInfo = dirs.map(dir => {
      try {
        const stats = statSync(dir);
        return { path: dir, exists: true, size: stats.size, isDirectory: stats.isDirectory() };
      } catch {
        return { path: dir, exists: false, size: 0, isDirectory: false };
      }
    });
    return { status: 'ok', directories: storageInfo };
  }

  async getBackups(page = 1, limit = 20) {
    try {
      if (!existsSync(BACKUP_ROOT)) mkdirSync(BACKUP_ROOT, { recursive: true });
      const files = readdirSync(BACKUP_ROOT)
        .filter(f => f.endsWith('.tar.gz') || f.endsWith('.sql.gz'))
        .map(f => {
          const fullPath = join(BACKUP_ROOT, f);
          const stats = statSync(fullPath);
          const type = f.startsWith('daily') ? 'daily' : f.startsWith('weekly') ? 'weekly' : f.startsWith('monthly') ? 'monthly' : 'manual';
          return {
            id: f.replace(/\.tar\.gz$/, '').replace(/\.sql\.gz$/, ''),
            filename: f,
            type,
            size: stats.size,
            createdAt: stats.birthtime.toISOString(),
            path: fullPath,
          };
        })
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      const total = files.length;
      const paginated = files.slice((page - 1) * limit, page * limit);
      return { data: paginated, total, page, limit };
    } catch {
      return { data: [], total: 0, page, limit };
    }
  }

  async createBackup(type: 'daily' | 'weekly' | 'monthly' | 'manual' = 'manual') {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const prefix = type === 'manual' ? 'manual' : type;
    const filename = `${prefix}-${timestamp}`;
    const backupPath = join(BACKUP_ROOT, filename);

    try {
      if (!existsSync(BACKUP_ROOT)) mkdirSync(BACKUP_ROOT, { recursive: true });
      const backupDir = join(BACKUP_ROOT, filename);
      mkdirSync(backupDir, { recursive: true });

      // Database backup (fail loudly — never report success for a failed/empty dump)
      const dbUrl = new URL(env.databaseUrl);
      const dumpResult = spawnSync('pg_dump', [
        '-h', dbUrl.hostname,
        '-p', String(dbUrl.port || 5432),
        '-U', dbUrl.username,
        '-d', dbUrl.pathname.replace('/', ''),
        '-F', 'c',
        '-f', join(backupDir, 'database.dump'),
      ], {
        env: { ...process.env, PGPASSWORD: dbUrl.password },
        stdio: 'pipe',
        timeout: 60000,
      });
      if (dumpResult.error || dumpResult.status !== 0) {
        const reason = dumpResult.error?.message || dumpResult.stderr?.toString().trim() || `pg_dump exited with code ${dumpResult.status}`;
        rmSync(backupDir, { recursive: true, force: true });
        throw new Error(`Database backup failed: ${reason}`);
      }

      // Compress backup
      const compress = spawnSync('tar', ['-czf', `${backupPath}.tar.gz`, '-C', BACKUP_ROOT, filename], { timeout: 120000 });
      if (compress.error || compress.status !== 0) {
        const reason = compress.error?.message || compress.stderr?.toString().trim() || `tar exited with code ${compress.status}`;
        rmSync(backupDir, { recursive: true, force: true });
        throw new Error(`Backup compression failed: ${reason}`);
      }
      rmSync(backupDir, { recursive: true, force: true });

      const archivePath = `${backupPath}.tar.gz`;
      const stats = existsSync(archivePath) ? statSync(archivePath) : null;
      if (!stats || stats.size === 0) {
        throw new Error('Backup archive was not created or is empty');
      }

      let finalFilename = `${filename}.tar.gz`;
      let finalSize = stats.size;
      if (env.backupEncryptionKey) {
        const encryptedPath = `${archivePath}.enc`;
        writeFileSync(encryptedPath, encryptBackupBuffer(readFileSync(archivePath), env.backupEncryptionKey));
        rmSync(archivePath, { force: true });
        finalFilename = `${filename}.tar.gz.enc`;
        finalSize = statSync(encryptedPath).size;
      }

      await repo.addDeploymentLog({ action: `Backup ${type}: ${filename}`, status: 'success', details: `Size: ${finalSize} bytes` });

      return { success: true, filename: finalFilename, size: finalSize };
    } catch (err: any) {
      await repo.addDeploymentLog({ action: `Backup ${type}: ${filename}`, status: 'failure', details: err.message });
      return { success: false, error: err.message };
    }
  }

  async restoreBackup(backupId: string, components?: string[]) {
    if (!/^[a-zA-Z0-9._-]+$/.test(backupId)) {
      throw new BadRequestError('Invalid backup identifier');
    }
    const resolvedBackupDir = resolve(join(BACKUP_ROOT, backupId));
    if (!resolvedBackupDir.startsWith(`${BACKUP_ROOT}${sep}`)) {
      throw new BadRequestError('Invalid backup path');
    }
    const encryptedArchivePath = `${resolvedBackupDir}.tar.gz.enc`;
    const plainArchivePath = `${resolvedBackupDir}.tar.gz`;

    try {
      let archiveToExtract = plainArchivePath;
      let tempDecryptedPath: string | null = null;

      if (existsSync(encryptedArchivePath)) {
        if (!env.backupEncryptionKey) throw new Error('BACKUP_ENCRYPTION_KEY is required to restore encrypted backup');
        tempDecryptedPath = join(BACKUP_ROOT, `tmp-${backupId}.tar.gz`);
        writeFileSync(tempDecryptedPath, decryptBackupBuffer(readFileSync(encryptedArchivePath), env.backupEncryptionKey));
        archiveToExtract = tempDecryptedPath;
      } else if (!existsSync(plainArchivePath)) {
        throw new Error(`Backup ${backupId} not found`);
      }

      const restoreDir = join(BACKUP_ROOT, `restore-${backupId}`);
      mkdirSync(restoreDir, { recursive: true });

      const extract = spawnSync('tar', ['-xzf', archiveToExtract, '-C', restoreDir], { timeout: 60000 });
      if (tempDecryptedPath) rmSync(tempDecryptedPath, { force: true });
      if (extract.error) throw extract.error;

      // Database restore
      if (!components || components.includes('database')) {
        const dbDump = join(restoreDir, 'database.dump');
        if (existsSync(dbDump)) {
          const dbUrl = new URL(env.databaseUrl);
          const restore = spawnSync('pg_restore', [
            '-h', dbUrl.hostname,
            '-p', String(dbUrl.port || 5432),
            '-U', dbUrl.username,
            '-d', dbUrl.pathname.replace('/', ''),
            '-c', dbDump,
          ], {
            env: { ...process.env, PGPASSWORD: dbUrl.password },
            stdio: 'pipe',
            timeout: 120000,
          });
          if (restore.error || restore.status !== 0) {
            const reason = restore.error?.message || restore.stderr?.toString().trim() || `pg_restore exited with code ${restore.status}`;
            throw new Error(`Database restore failed: ${reason}`);
          }
        }
      }

      rmSync(restoreDir, { recursive: true, force: true });
      await repo.addDeploymentLog({ action: `Restore: ${backupId}`, status: 'success', details: `Components: ${components?.join(', ') || 'all'}` });
      return { success: true };
    } catch (err: any) {
      await repo.addDeploymentLog({ action: `Restore: ${backupId}`, status: 'failure', details: err.message });
      return { success: false, error: err.message };
    }
  }

  async getDeploymentLogs(page = 1, limit = 50) {
    return repo.getDeploymentLogs(page, limit);
  }

  async getSecurityEvents(page = 1, limit = 50) {
    return repo.getSecurityEvents(page, limit);
  }

  async getStorageInfo() {
    const dirs = [
      { name: 'uploads', path: UPLOAD_PATH },
      { name: 'resources', path: RESOURCE_PATH },
      { name: 'recordings', path: RECORDING_PATH },
      { name: 'backups', path: BACKUP_ROOT },
      { name: 'logs', path: '/opt/kes-lms/logs' },
    ];

    return dirs.map(dir => {
      try {
        if (!existsSync(dir.path)) return { ...dir, exists: false, size: 0 };
        const stats = statSync(dir.path);
        return { ...dir, exists: true, size: stats.size, isDirectory: stats.isDirectory() };
      } catch {
        return { ...dir, exists: false, size: 0 };
      }
    });
  }

  getEnvInfo(_showSecrets = false) {
    const safeEnv: Record<string, string> = {};
    const secrets = new Set([
      'JWT_ACCESS_SECRET',
      'JWT_REFRESH_SECRET',
      'SMTP_USER',
      'SMTP_PASS',
      'VAPID_PRIVATE_KEY',
      'BACKUP_ENCRYPTION_KEY',
      'DATABASE_URL',
      'AI_ENCRYPTION_KEY',
      'TWO_FACTOR_ENCRYPTION_KEY',
      'COOKIE_SECRET',
    ]);
    for (const [key, value] of Object.entries(process.env)) {
      if (secrets.has(key)) {
        safeEnv[key] = value ? '***' : '';
      } else if (
        key.startsWith('VAPID_') ||
        key.startsWith('JWT_') ||
        key.startsWith('SMTP_') ||
        key.startsWith('NODE_') ||
        key.startsWith('PORT') ||
        key.startsWith('API_') ||
        key.startsWith('AI_') ||
        key.startsWith('COOKIE_') ||
        key.startsWith('MAX_') ||
        key.startsWith('TWO_FACTOR_')
      ) {
        safeEnv[key] = value || '';
      }
    }
    return safeEnv;
  }
}
