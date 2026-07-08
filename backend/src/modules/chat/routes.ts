import { Router } from 'express';
import { ChatController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';

const router = Router();
const ctrl = new ChatController();

router.post('/chat', authenticate, ctrl.sendMessage.bind(ctrl));
router.post('/chat/stream', authenticate, ctrl.streamMessage.bind(ctrl));

router.get('/conversations', authenticate, ctrl.listSessions.bind(ctrl));
router.post('/conversations', authenticate, ctrl.sendMessage.bind(ctrl));
router.get('/conversations/:id', authenticate, ctrl.getSession.bind(ctrl));
router.put('/conversations/:id', authenticate, ctrl.updateSession.bind(ctrl));
router.delete('/conversations/:id', authenticate, ctrl.deleteSession.bind(ctrl));
router.get('/conversations/:id/export', authenticate, ctrl.exportSession.bind(ctrl));

router.get('/admin/conversations', authenticate, authorize('ADMIN'), ctrl.listAllSessions.bind(ctrl));
router.get('/admin/history', authenticate, authorize('ADMIN'), ctrl.getChatHistory.bind(ctrl));

router.post('/knowledge/upload', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.uploadKnowledge.bind(ctrl));
router.post('/knowledge/website', authenticate, authorize('ADMIN', 'TEACHER'), ctrl.uploadWebsiteKnowledge.bind(ctrl));

export default router;
