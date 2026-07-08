import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createLearningOutcomeSchema, updateLearningOutcomeSchema } from './learning-outcomes.validator';
import { LearningOutcomeController } from './learning-outcomes.controller';

const router = Router();
const controller = new LearningOutcomeController();

router.get('/', authenticate, controller.list.bind(controller));
router.get('/:id', authenticate, controller.get.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createLearningOutcomeSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateLearningOutcomeSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));

export default router;
