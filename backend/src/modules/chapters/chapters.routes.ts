import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createChapterSchema, updateChapterSchema } from './chapters.validator';
import { ChapterController } from './chapters.controller';

const router = Router();
const controller = new ChapterController();

router.patch('/reorder', authenticate, authorize('ADMIN'), controller.reorder.bind(controller));

router.get('/', authenticate, controller.list.bind(controller));
router.get('/:id', authenticate, controller.get.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createChapterSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateChapterSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));

export default router;
