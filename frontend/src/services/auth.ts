import api from './api';
import { LoginResponse, TwoFactorSetupData, TwoFactorStatus } from '@/types';

export const authService = {
  async login(username: string, password: string, deviceId?: string, deviceName?: string) {
    const response = await api.post<{ success: boolean; data: LoginResponse }>('/auth/login', {
      username,
      password,
      deviceId,
      deviceName,
    });
    return response.data;
  },

  async verifyLogin2FA(challengeToken: string, code: string) {
    const response = await api.post<{ success: boolean; data: LoginResponse }>('/auth/login/2fa', {
      challengeToken,
      code,
    });
    return response.data;
  },

  async getTwoFactorStatus() {
    const response = await api.get<{ success: boolean; data: TwoFactorStatus }>('/auth/2fa/status');
    return response.data;
  },

  async setupTwoFactor() {
    const response = await api.post<{ success: boolean; data: TwoFactorSetupData }>('/auth/2fa/setup');
    return response.data;
  },

  async verifyTwoFactorSetup(code: string) {
    const response = await api.post<{ success: boolean; data: { enabled: boolean; recoveryCodes: string[] } }>(
      '/auth/2fa/verify-setup',
      { code }
    );
    return response.data;
  },

  async disableTwoFactor(password: string, code: string) {
    const response = await api.post<{ success: boolean; data: { enabled: boolean } }>(
      '/auth/2fa/disable',
      { password, code }
    );
    return response.data;
  },

  async regenerateRecoveryCodes(password: string, code: string) {
    const response = await api.post<{ success: boolean; data: { recoveryCodes: string[] } }>(
      '/auth/2fa/recovery-codes/regenerate',
      { password, code }
    );
    return response.data;
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  async refreshTokens() {
    const response = await api.post('/auth/refresh');
    return response.data;
  },

  async changePassword(currentPassword: string, newPassword: string) {
    const response = await api.post('/auth/change-password', {
      currentPassword,
      newPassword,
    });
    return response.data;
  },

  async forgotPassword(email: string) {
    const response = await api.post('/auth/forgot-password', { email });
    return response.data;
  },

  async resetPassword(token: string, password: string) {
    const response = await api.post('/auth/reset-password', { token, password });
    return response.data;
  },

  async getMe() {
    const response = await api.get('/auth/me');
    return response.data;
  },
};
