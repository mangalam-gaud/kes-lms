import { Router } from 'express';
import { AuthController } from './auth.controller';
import { authenticate, authorize } from '../../middleware/auth';
import { validate } from '../../middleware/validate';
import { validateCsrfToken, generateCsrfToken } from '../../middleware/csrf';
import { authLimiter, forgotPasswordLimiter, emailVerifyLimiter } from '../../middleware/rateLimiter';
import {
  loginSchema,
  login2FASchema,
  verify2FASetupSchema,
  disable2FASchema,
  regenerateRecoveryCodesSchema,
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
router.post('/login/2fa', authLimiter, validate(login2FASchema), controller.verifyTwoFactorLogin.bind(controller));
router.get('/2fa/status', authenticate, controller.getTwoFactorStatus.bind(controller));
router.post('/2fa/setup', authenticate, validateCsrfToken, controller.setupTwoFactor.bind(controller));
router.post('/2fa/verify-setup', authenticate, authLimiter, validateCsrfToken, validate(verify2FASetupSchema), controller.verifyTwoFactorSetup.bind(controller));
router.post('/2fa/disable', authenticate, authLimiter, validateCsrfToken, validate(disable2FASchema), controller.disableTwoFactor.bind(controller));
router.post('/2fa/recovery-codes/regenerate', authenticate, authLimiter, validateCsrfToken, validate(regenerateRecoveryCodesSchema), controller.regenerateRecoveryCodes.bind(controller));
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
