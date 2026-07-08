import { SystemRepository } from './repository';
import { execSync, spawnSync } from 'child_process';
import { existsSync, mkdirSync, readdirSync, statSync } from 'fs';
import { join, resolve } from 'path';
import { env } from '../../config/env';
import { BadRequestError } from '../../utils/errors';

const repo = new SystemRepository();

const BACKUP_ROOT = resolve(env.backupPath || '/opt/kes-lms/backups');
const UPLOAD_PATH = resolve(env.uploadPath || '/opt/kes-lms/uploads');
const RESOURCE_PATH = resolve(join(process.cwd(), '..', 'resources'));
const RECORDING_PATH = resolve(env.recordingPath || '/opt/kes-lms/recordings');

export class SystemService {
  async getHealth() {
    const dbHealth = await repo.getDatabaseHealth();
    const memory = process.memoryUsage();
    const uptime = process.uptime();

    let storage: any;
    try {
      const disk = execSync('df -k /opt/kes-lms').toString().split('\n')[1]?.split(/\s+/);
      storage = {
        status: 'ok',
        total: disk ? parseInt(disk[1]) * 1024 : 0,
        used: disk ? parseInt(disk[2]) * 1024 : 0,
        free: disk ? parseInt(disk[3]) * 1024 : 0,
        usagePercent: disk ? Math.round((parseInt(disk[2]) / parseInt(disk[1])) * 100) : 0,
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

      // Database backup
      try {
        const dbUrl = new URL(env.databaseUrl);
        const result = spawnSync('pg_dump', [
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
        if (result.error) throw result.error;
      } catch (dbErr: any) {
        await repo.addDeploymentLog({ action: `Backup DB failed: ${filename}`, status: 'failure', details: dbErr.message });
      }

      // Compress backup
      try {
        const compress = spawnSync('tar', ['-czf', `${backupPath}.tar.gz`, '-C', BACKUP_ROOT, filename], { timeout: 120000 });
        if (!compress.error) {
          spawnSync('rm', ['-rf', backupDir]);
        }
      } catch { /* compression failed */ }

      const stats = existsSync(`${backupPath}.tar.gz`) ? statSync(`${backupPath}.tar.gz`) : null;
      await repo.addDeploymentLog({ action: `Backup ${type}: ${filename}`, status: 'success', details: `Size: ${stats?.size || 0} bytes` });

      return { success: true, filename: `${filename}.tar.gz`, size: stats?.size || 0 };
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
    if (!resolvedBackupDir.startsWith(BACKUP_ROOT)) {
      throw new BadRequestError('Invalid backup path');
    }
    const archivePath = `${resolvedBackupDir}.tar.gz`;

    try {
      if (!existsSync(archivePath)) throw new Error(`Backup ${backupId} not found`);

      const restoreDir = join(BACKUP_ROOT, `restore-${backupId}`);
      mkdirSync(restoreDir, { recursive: true });

      const extract = spawnSync('tar', ['-xzf', archivePath, '-C', restoreDir], { timeout: 60000 });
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
          if (restore.error) throw restore.error;
        }
      }

      spawnSync('rm', ['-rf', restoreDir]);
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

  getEnvInfo(showSecrets = false) {
    const safeEnv: Record<string, string> = {};
    const secrets = ['JWT_ACCESS_SECRET', 'JWT_REFRESH_SECRET', 'SMTP_USER', 'SMTP_PASS', 'VAPID_PRIVATE_KEY', 'BACKUP_ENCRYPTION_KEY', 'DATABASE_URL', 'AI_ENCRYPTION_KEY'];
    for (const [key, value] of Object.entries(process.env)) {
      if (secrets.includes(key) && !showSecrets) safeEnv[key] = '***';
      else if (key.startsWith('VAPID_') || key.startsWith('JWT_') || key.startsWith('SMTP_') || key.startsWith('NODE_') || key.startsWith('PORT') || key.startsWith('API_') || key.startsWith('AI_') || key.startsWith('COOKIE_') || key.startsWith('MAX_')) {
        const val = value || '';
        safeEnv[key] = showSecrets ? val : (secrets.includes(key) ? '***' : val);
      }
    }
    return safeEnv;
  }
}
