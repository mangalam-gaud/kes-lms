import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { DownloadController } from './controller';

const router = Router();
const ctrl = new DownloadController();

router.use(authenticate);

router.get('/', authorize('ADMIN'), ctrl.list.bind(ctrl));
router.get('/my', ctrl.myDownloads.bind(ctrl));
router.get('/:id', ctrl.getById.bind(ctrl));
router.post('/log', ctrl.logDownload.bind(ctrl));
router.delete('/:id', ctrl.deleteDownload.bind(ctrl));

export default router;
