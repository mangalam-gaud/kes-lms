import { Request, Response, NextFunction } from 'express';
import { AuthService } from './auth.service';
import { successResponse } from '../../dto/response.dto';
import {
  LoginInput,
  Login2FAInput,
  Verify2FASetupInput,
  Disable2FAInput,
  RegenerateRecoveryCodesInput,
  ChangePasswordInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  VerifyEmailInput,
  ResendVerificationInput,
} from './auth.validator';
import { env } from '../../config/env';
import { verifyTurnstileToken } from '../../utils/turnstile';
import { EVENTS, eventBus } from '../../events';
import { issueCsrfToken } from '../../middleware/csrf';
import { setSessionCookie, clearSessionCookie } from '../../utils/cookies';

const authService = new AuthService();

export class AuthController {
  async login(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { username, password, deviceId, deviceName, turnstileToken } = req.body as LoginInput;

      const requireTurnstile = env.isProduction() && Boolean(env.cloudflareTurnstileSecretKey);
      if (requireTurnstile && !turnstileToken) {
        res.status(400).json({ success: false, error: 'CAPTCHA verification is required' });
        return;
      }
      if (turnstileToken) {
        const valid = await verifyTurnstileToken(turnstileToken);
        if (!valid) {
          res.status(400).json({ success: false, error: 'CAPTCHA verification failed' });
          return;
        }
      }

      const result = await authService.login(
        username,
        password,
        req.ip || req.socket.remoteAddress,
        req.headers['user-agent'],
        deviceId,
        deviceName
      );

      if (result.requiresTwoFactor) {
        res.json(successResponse({
          requiresTwoFactor: true,
          challengeToken: result.challengeToken,
          userHint: result.userHint,
        }, 'Two-factor verification required'));
        return;
      }

      setSessionCookie(res, req, 'accessToken', result.accessToken, {
        httpOnly: true,
        maxAgeMs: 15 * 60 * 1000,
      });

      setSessionCookie(res, req, 'refreshToken', result.refreshToken, {
        httpOnly: true,
        maxAgeMs: 7 * 24 * 60 * 60 * 1000,
      });

      await issueCsrfToken(req, res);

      res.json(successResponse({
        user: result.user,
        mustChangePassword: result.mustChangePassword,
      }, 'Login successful'));
    } catch (error) {
      next(error);
    }
  }

  async verifyTwoFactorLogin(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { challengeToken, code } = req.body as Login2FAInput;
      const result = await authService.verifyTwoFactorLogin(challengeToken, code);

      setSessionCookie(res, req, 'accessToken', result.accessToken, {
        httpOnly: true,
        maxAgeMs: 15 * 60 * 1000,
      });

      setSessionCookie(res, req, 'refreshToken', result.refreshToken, {
        httpOnly: true,
        maxAgeMs: 7 * 24 * 60 * 60 * 1000,
      });

      await issueCsrfToken(req, res);

      res.json(successResponse({
        user: result.user,
        mustChangePassword: result.mustChangePassword,
        usedRecoveryCode: result.usedRecoveryCode,
      }, result.usedRecoveryCode ? 'Signed in with backup recovery code' : 'Login successful'));
    } catch (error) {
      next(error);
    }
  }

  async getTwoFactorStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const status = await authService.getTwoFactorStatus(req.user!.id);
      res.json(successResponse(status));
    } catch (error) {
      next(error);
    }
  }

  async setupTwoFactor(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await authService.initiateTwoFactorSetup(req.user!.id);
      res.json(successResponse(result, 'Two-factor setup initiated'));
    } catch (error) {
      next(error);
    }
  }

  async verifyTwoFactorSetup(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { code } = req.body as Verify2FASetupInput;
      const result = await authService.confirmTwoFactorSetup(req.user!.id, code);
      res.json(successResponse(result, 'Two-factor authentication enabled'));
    } catch (error) {
      next(error);
    }
  }

  async disableTwoFactor(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { password, code } = req.body as Disable2FAInput;
      await authService.disableTwoFactor(req.user!.id, password, code);
      res.json(successResponse({ enabled: false }, 'Two-factor authentication disabled'));
    } catch (error) {
      next(error);
    }
  }

  async regenerateRecoveryCodes(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { password, code } = req.body as RegenerateRecoveryCodesInput;
      const result = await authService.regenerateRecoveryCodes(req.user!.id, password, code);
      res.json(successResponse(result, 'Recovery codes regenerated'));
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await authService.logout(req.user!.id);
      clearSessionCookie(res, req, 'accessToken', { httpOnly: true });
      clearSessionCookie(res, req, 'refreshToken', { httpOnly: true });
      clearSessionCookie(res, req, 'csrf-token', { httpOnly: false });
      clearSessionCookie(res, req, 'csrf-sid', { httpOnly: true });
      res.json(successResponse(null, 'Logged out successfully'));
    } catch (error) {
      next(error);
    }
  }

  async refreshTokens(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const refreshToken = req.cookies?.refreshToken || req.body?.refreshToken;
      if (!refreshToken) {
        res.status(401).json({ success: false, error: 'Refresh token is required' });
        return;
      }

      const result = await authService.refreshTokens(refreshToken);

      setSessionCookie(res, req, 'accessToken', result.tokens.accessToken, {
        httpOnly: true,
        maxAgeMs: 15 * 60 * 1000,
      });

      setSessionCookie(res, req, 'refreshToken', result.refreshToken, {
        httpOnly: true,
        maxAgeMs: 7 * 24 * 60 * 60 * 1000,
      });

      await issueCsrfToken(req, res);

      res.json(successResponse(null, 'Tokens refreshed'));
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { currentPassword, newPassword } = req.body as ChangePasswordInput;
      await authService.changePassword(req.user!.id, currentPassword, newPassword);
      clearSessionCookie(res, req, 'accessToken', { httpOnly: true });
      clearSessionCookie(res, req, 'refreshToken', { httpOnly: true });
      clearSessionCookie(res, req, 'csrf-token', { httpOnly: false });
      clearSessionCookie(res, req, 'csrf-sid', { httpOnly: true });
      res.json(successResponse(null, 'Password changed successfully. Please login again.'));
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email, turnstileToken } = req.body as ForgotPasswordInput;

      const requireTurnstile = env.isProduction() && Boolean(env.cloudflareTurnstileSecretKey);
      if (requireTurnstile && !turnstileToken) {
        res.status(400).json({ success: false, error: 'CAPTCHA verification is required' });
        return;
      }
      if (turnstileToken) {
        const valid = await verifyTurnstileToken(turnstileToken);
        if (!valid) {
          res.status(400).json({ success: false, error: 'CAPTCHA verification failed' });
          return;
        }
      }

      const token = await authService.forgotPassword(email);
      if (token) {
        eventBus.emit(EVENTS.PASSWORD_RESET_REQUESTED, { email, token });
      }
      res.json(successResponse(null, 'If the email exists, a reset link has been sent'));
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token, password } = req.body as ResetPasswordInput;
      await authService.resetPassword(token, password);
      res.json(successResponse(null, 'Password has been reset successfully'));
    } catch (error) {
      next(error);
    }
  }

  async me(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const user = await authService.me(req.user!.id);
      res.json(successResponse(user));
    } catch (error) {
      next(error);
    }
  }

  async verifyEmail(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { token } = req.body as VerifyEmailInput;
      await authService.verifyEmail(token);
      res.json(successResponse(null, 'Email verified successfully'));
    } catch (error) {
      next(error);
    }
  }

  async resendVerification(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { email } = req.body as ResendVerificationInput;
      const token = await authService.resendVerification(email);
      if (token) {
        eventBus.emit(EVENTS.EMAIL_VERIFICATION_REQUESTED, { email, token });
      }
      res.json(successResponse(null, 'If the email exists, a verification link has been sent'));
    } catch (error) {
      next(error);
    }
  }

  async getSessions(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sessions = await authService.getSessions(req.user!.id);
      res.json(successResponse(sessions));
    } catch (error) {
      next(error);
    }
  }

  async revokeSession(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { sessionId } = req.params;
      await authService.revokeSession(req.user!.id, sessionId);
      res.json(successResponse(null, 'Session revoked'));
    } catch (error) {
      next(error);
    }
  }

  async getDevices(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const devices = await authService.getDevices(req.user!.id);
      res.json(successResponse(devices));
    } catch (error) {
      next(error);
    }
  }

  async removeDevice(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { deviceId } = req.params;
      await authService.removeDevice(req.user!.id, deviceId);
      res.json(successResponse(null, 'Device removed'));
    } catch (error) {
      next(error);
    }
  }

  async getMySecurityLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const result = await authService.getSecurityLogs(req.user!.id, page, limit);
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }

  async getAllSecurityLogs(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const page = Math.max(1, parseInt(req.query.page as string, 10) || 1);
      const limit = Math.min(100, Math.max(1, parseInt(req.query.limit as string, 10) || 20));
      const result = await authService.getAllSecurityLogs(page, limit);
      res.json(successResponse(result));
    } catch (error) {
      next(error);
    }
  }
}
