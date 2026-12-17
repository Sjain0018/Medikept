import { create } from 'zustand';
import { AuthUser, UserPreferences, UserRole } from '../types/models.types';
import { authApi } from '../api/auth.api';
import { clearTokens, getAccessToken, saveTokens } from '../api/client';

interface AuthState {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  bootstrap: () => Promise<void>;
  setSession: (user: AuthUser, accessToken: string, refreshToken: string) => Promise<void>;
  refreshUser: () => Promise<void>;
  switchRole: (role: UserRole) => Promise<void>;
  updatePreferences: (prefs: Partial<UserPreferences>) => Promise<void>;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isLoading: true,
  isAuthenticated: false,

  bootstrap: async () => {
    try {
      const token = await getAccessToken();
      if (!token) {
        set({ isLoading: false, isAuthenticated: false, user: null });
        return;
      }
      const user = await authApi.getMe();
      set({ user, isAuthenticated: true, isLoading: false });
    } catch {
      await clearTokens();
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  setSession: async (user, accessToken, refreshToken) => {
    await saveTokens(accessToken, refreshToken);
    set({ user, isAuthenticated: true, isLoading: false });
  },

  refreshUser: async () => {
    if (!get().isAuthenticated) return;
    const user = await authApi.getMe();
    set({ user });
  },

  switchRole: async (activeRole) => {
    const updated = await authApi.switchRole(activeRole);
    set({ user: updated });
  },

  updatePreferences: async (prefs) => {
    const updated = await authApi.updatePreferences(prefs);
    set({ user: updated });
  },

  logout: async () => {
    await clearTokens();
    set({ user: null, isAuthenticated: false });
  },
}));
