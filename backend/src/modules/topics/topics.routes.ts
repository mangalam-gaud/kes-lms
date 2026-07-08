import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createTopicSchema, updateTopicSchema } from './topics.validator';
import { TopicController } from './topics.controller';

const router = Router();
const controller = new TopicController();

router.patch('/reorder', authenticate, authorize('ADMIN'), controller.reorder.bind(controller));

router.get('/', authenticate, controller.list.bind(controller));
router.get('/:id', authenticate, controller.get.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createTopicSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateTopicSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));

export default router;
