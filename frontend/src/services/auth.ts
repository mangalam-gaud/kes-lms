import api from './api';
import { LoginResponse } from '@/types';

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
