import { Router } from 'express';
import { HolidayController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { createHolidaySchema, updateHolidaySchema, holidayQuerySchema } from './validators';

const router = Router();
const controller = new HolidayController();

router.get('/', authenticate, validate(holidayQuerySchema, 'query'), controller.list.bind(controller));
router.get('/upcoming', authenticate, controller.getUpcoming.bind(controller));
router.get('/:id', authenticate, controller.getById.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createHolidaySchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateHolidaySchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));

export default router;
