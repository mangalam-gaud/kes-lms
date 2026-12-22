import { Router } from 'express';
import { AIController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const ctrl = new AIController();

router.get('/queue', authenticate, authorize('ADMIN'), ctrl.getQueueSnapshot.bind(ctrl));
router.post('/providers/batch', authenticate, authorize('ADMIN'), ctrl.batchCreateProviders.bind(ctrl));
router.post('/providers/queue/retry-all', authenticate, authorize('ADMIN'), ctrl.retryAllQuarantined.bind(ctrl));
router.post('/providers/queue/test-rotation', authenticate, authorize('ADMIN'), ctrl.testNextRotationSlot.bind(ctrl));

router.get('/providers', authenticate, authorize('ADMIN'), ctrl.listProviders.bind(ctrl));
router.post('/providers', authenticate, authorize('ADMIN'), ctrl.createProvider.bind(ctrl));
router.get('/providers/analytics', authenticate, authorize('ADMIN'), ctrl.getAnalytics.bind(ctrl));
router.get('/providers/:id', authenticate, authorize('ADMIN'), ctrl.getProvider.bind(ctrl));
router.put('/providers/:id', authenticate, authorize('ADMIN'), ctrl.updateProvider.bind(ctrl));
router.delete('/providers/:id', authenticate, authorize('ADMIN'), ctrl.deleteProvider.bind(ctrl));
router.post('/providers/:id/activate', authenticate, authorize('ADMIN'), ctrl.activateProvider.bind(ctrl));
router.post('/providers/:id/deactivate', authenticate, authorize('ADMIN'), ctrl.deactivateProvider.bind(ctrl));
router.post('/providers/:id/disable', authenticate, authorize('ADMIN'), ctrl.disableProvider.bind(ctrl));
router.post('/providers/:id/queue/join', authenticate, authorize('ADMIN'), ctrl.activateProvider.bind(ctrl));
router.post('/providers/:id/queue/remove', authenticate, authorize('ADMIN'), ctrl.deactivateProvider.bind(ctrl));
router.post('/providers/:id/queue/retry', authenticate, authorize('ADMIN'), ctrl.retryProvider.bind(ctrl));
router.post('/providers/:id/test', authenticate, authorize('ADMIN'), ctrl.testProvider.bind(ctrl));
router.get('/providers/:id/events', authenticate, authorize('ADMIN'), ctrl.getProviderEvents.bind(ctrl));

router.get('/knowledge', authenticate, ctrl.listKnowledge.bind(ctrl));
router.get('/knowledge/analytics', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.getKnowledgeAnalytics.bind(ctrl));
router.get('/knowledge/:id', authenticate, ctrl.getKnowledge.bind(ctrl));
router.delete('/knowledge/:id', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.deleteKnowledge.bind(ctrl));

export default router;
