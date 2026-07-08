import { Router } from 'express';
import { SystemController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const ctrl = new SystemController();

// Public health endpoints (no auth required)
router.get('/health', ctrl.health.bind(ctrl));
router.get('/health/application', ctrl.appHealth.bind(ctrl));
router.get('/health/database', ctrl.dbHealth.bind(ctrl));
router.get('/health/storage', ctrl.storageHealth.bind(ctrl));

// Admin system management (auth required)
router.get('/system/health', authenticate, authorize('ADMIN'), ctrl.getSystemHealth.bind(ctrl));
router.get('/system/logs', authenticate, authorize('ADMIN'), ctrl.getDeploymentLogs.bind(ctrl));
router.get('/system/backups', authenticate, authorize('ADMIN'), ctrl.getBackups.bind(ctrl));
router.post('/system/backups', authenticate, authorize('ADMIN'), ctrl.createBackup.bind(ctrl));
router.post('/system/restore', authenticate, authorize('ADMIN'), ctrl.restoreBackup.bind(ctrl));
router.get('/system/security-events', authenticate, authorize('ADMIN'), ctrl.getSecurityEvents.bind(ctrl));
router.get('/system/storage', authenticate, authorize('ADMIN'), ctrl.getStorageInfo.bind(ctrl));
router.get('/system/environment', authenticate, authorize('ADMIN'), ctrl.getEnvInfo.bind(ctrl));

export default router;
