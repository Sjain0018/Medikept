import { apiClient } from './client';
import { AuthUser, UserPreferences, UserRole } from '../types/models.types';

export const authApi = {
  registerEmail: async (payload: {
    name: string;
    email: string;
    password: string;
    activeRole: UserRole;
  }) => {
    const res = await apiClient.post('/auth/register-email', payload);
    return res.data.data as { user: AuthUser; accessToken: string; refreshToken: string };
  },

  loginEmail: async (payload: { email: string; password: string }) => {
    const res = await apiClient.post('/auth/login-email', payload);
    return res.data.data as { user: AuthUser; accessToken: string; refreshToken: string };
  },

  requestOtp: async (payload: { phone: string; name?: string; activeRole?: UserRole }) => {
    const res = await apiClient.post('/auth/otp/request', payload);
    return res.data.data as { message: string; expiresInSeconds: number; devOtp?: string };
  },

  verifyOtp: async (payload: { phone: string; otp: string }) => {
    const res = await apiClient.post('/auth/otp/verify', payload);
    return res.data.data as { user: AuthUser; accessToken: string; refreshToken: string };
  },

  getMe: async () => {
    const res = await apiClient.get('/auth/me');
    return res.data.data.user as AuthUser;
  },

  switchRole: async (activeRole: UserRole) => {
    const res = await apiClient.patch('/auth/role', { activeRole });
    return res.data.data.user as AuthUser;
  },

  updatePreferences: async (prefs: Partial<UserPreferences>) => {
    const res = await apiClient.patch('/auth/preferences', prefs);
    return res.data.data.user as AuthUser;
  },

  registerPushToken: async (payload: {
    token: string;
    platform: 'ios' | 'android';
    deviceId?: string;
  }) => {
    await apiClient.post('/auth/push-token', payload);
  },
};
