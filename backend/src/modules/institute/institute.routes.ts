import { Router } from 'express';
import { InstituteController } from './institute.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { updateInstituteSchema } from './institute.validator';

const router = Router();
const controller = new InstituteController();

router.get('/', authenticate, controller.get.bind(controller));
router.put('/', authenticate, authorize('ADMIN'), validate(updateInstituteSchema), controller.update.bind(controller));

export default router;
