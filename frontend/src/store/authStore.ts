import { create } from 'zustand';
import { api } from '../services/api';
import { User } from '../types';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  permissions: string[];
  login: (email: string, password: string, tenantId?: string) => Promise<void>;
  register: (data: RegisterData) => Promise<void>;
  logout: () => void;
  fetchMe: () => Promise<void>;
}

interface RegisterData {
  tenantName: string;
  tenantSlug: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isAuthenticated: !!localStorage.getItem('callme_token'),
  isLoading: false,
  permissions: [],

  login: async (email, password, tenantId) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post('/auth/login', { email, password, tenantId });
      localStorage.setItem('callme_token', data.token);
      localStorage.setItem('callme_refresh_token', data.refreshToken);
      set({ user: data.user, isAuthenticated: true, isLoading: false });

      const permRes = await api.get('/auth/permissions');
      set({ permissions: permRes.data.permissions });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  register: async (registerData) => {
    set({ isLoading: true });
    try {
      const { data } = await api.post('/auth/register', registerData);
      localStorage.setItem('callme_token', data.data.token);
      localStorage.setItem('callme_refresh_token', data.data.refreshToken);
      set({
        user: {
          userId: data.data.user.id,
          email: data.data.user.email,
          firstName: '',
          lastName: '',
          role: data.data.user.role,
          tenantId: data.data.tenant.id,
        },
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      set({ isLoading: false });
      throw error;
    }
  },

  logout: () => {
    localStorage.removeItem('callme_token');
    localStorage.removeItem('callme_refresh_token');
    set({ user: null, isAuthenticated: false, permissions: [] });
  },

  fetchMe: async () => {
    try {
      const [meRes, permRes] = await Promise.all([
        api.get('/auth/me'),
        api.get('/auth/permissions'),
      ]);
      set({
        user: meRes.data.user,
        isAuthenticated: true,
        permissions: permRes.data.permissions,
      });
    } catch {
      set({ user: null, isAuthenticated: false, permissions: [] });
    }
  },
}));
