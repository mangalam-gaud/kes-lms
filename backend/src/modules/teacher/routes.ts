import { Router } from 'express';
import { TeacherController } from './controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import {
  createTeacherSchema,
  updateTeacherSchema,
  teacherQuerySchema,
  updateAvailabilitySchema,
  assignSubjectSchema,
  assignBatchSchema,
} from './validators';
import multer from 'multer';

const router = Router();
const controller = new TeacherController();
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/png', 'image/jpeg', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPEG, and WEBP files are allowed'));
    }
  },
});

router.get('/', authenticate, authorize('ADMIN', 'TEACHER'), validate(teacherQuerySchema, 'query'), controller.list.bind(controller));
router.get('/export', authenticate, authorize('ADMIN'), controller.exportTeachers.bind(controller));
router.get('/profile', authenticate, authorize('TEACHER'), controller.getProfile.bind(controller));
router.put('/profile-photo', authenticate, authorize('TEACHER'), upload.single('photo'), controller.updateProfilePhoto.bind(controller));
router.get('/:id', authenticate, authorize('ADMIN', 'TEACHER'), controller.getById.bind(controller));
router.get('/:id/workload', authenticate, authorize('ADMIN', 'TEACHER'), controller.getWorkload.bind(controller));
router.post('/', authenticate, authorize('ADMIN'), validate(createTeacherSchema), controller.create.bind(controller));
router.put('/:id', authenticate, authorize('ADMIN'), validate(updateTeacherSchema), controller.update.bind(controller));
router.delete('/:id', authenticate, authorize('ADMIN'), controller.delete.bind(controller));
router.patch('/:id/restore', authenticate, authorize('ADMIN'), controller.restore.bind(controller));
router.put('/:id/availability', authenticate, authorize('ADMIN', 'TEACHER'), validate(updateAvailabilitySchema), controller.updateAvailability.bind(controller));
router.post('/:id/subjects', authenticate, authorize('ADMIN'), validate(assignSubjectSchema), controller.assignSubject.bind(controller));
router.delete('/:id/subjects/:subjectId', authenticate, authorize('ADMIN'), controller.removeSubject.bind(controller));
router.post('/:id/batches', authenticate, authorize('ADMIN'), validate(assignBatchSchema), controller.assignBatch.bind(controller));
router.delete('/:id/batches/:batchId', authenticate, authorize('ADMIN'), controller.removeBatch.bind(controller));

export default router;
