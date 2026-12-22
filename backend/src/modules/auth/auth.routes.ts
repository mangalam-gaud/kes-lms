import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { validateCsrfToken, generateCsrfToken } from '../../middleware/csrf';
import { authLimiter, forgotPasswordLimiter, emailVerifyLimiter } from '../../middleware/rateLimiter';
import {
  loginSchema,
  changePasswordSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
  verifyEmailSchema,
  resendVerificationSchema,
} from './auth.validator';

const router = Router();
const controller = new AuthController();

router.get('/csrf-token', generateCsrfToken);

router.post('/login', authLimiter, validate(loginSchema), controller.login.bind(controller));
router.post('/logout', authenticate, validateCsrfToken, controller.logout.bind(controller));
router.post('/refresh', controller.refreshTokens.bind(controller));
router.post('/change-password', authenticate, validateCsrfToken, validate(changePasswordSchema), controller.changePassword.bind(controller));
router.post('/forgot-password', forgotPasswordLimiter, validate(forgotPasswordSchema), controller.forgotPassword.bind(controller));
router.post('/reset-password', authLimiter, validate(resetPasswordSchema), controller.resetPassword.bind(controller));
router.get('/me', authenticate, controller.me.bind(controller));

router.post('/verify-email', emailVerifyLimiter, validate(verifyEmailSchema), controller.verifyEmail.bind(controller));
router.post('/resend-verification', emailVerifyLimiter, validate(resendVerificationSchema), controller.resendVerification.bind(controller));

router.get('/sessions', authenticate, controller.getSessions.bind(controller));
router.delete('/sessions/:sessionId', authenticate, validateCsrfToken, controller.revokeSession.bind(controller));

router.get('/devices', authenticate, controller.getDevices.bind(controller));
router.delete('/devices/:deviceId', authenticate, validateCsrfToken, controller.removeDevice.bind(controller));

router.get('/security-logs', authenticate, controller.getMySecurityLogs.bind(controller));
router.get('/security-logs/all', authenticate, authorize('ADMIN'), controller.getAllSecurityLogs.bind(controller));

export default router;
