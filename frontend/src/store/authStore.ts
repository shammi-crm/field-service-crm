import { create } from 'zustand';
import { storage } from '../utils/storage';
import { authAPI } from '../services/api';

export interface User {
  id: string;
  email: string;
  username?: string;
  name: string;
  first_name?: string;
  last_name?: string;
  full_name?: string;
  role: string;
  employee_id?: string;
  phone?: string;
  avatar?: string;
  is_active?: boolean;
  service_area_ids?: string[];
  service_areas?: string[];
}

interface AuthState {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  error: string | null;
  login: (login_id: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  loadUser: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  token: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,

  login: async (login_id: string, password: string) => {
    set({ isLoading: true, error: null });
    try {
      const response = await authAPI.login(login_id, password);
      const { token, user } = response.data;

      await storage.setItem('auth_token', token);

      set({
        user,
        token,
        isAuthenticated: true,
        isLoading: false,
        error: null,
      });
      return true;
    } catch (error: any) {
      const message = error.response?.data?.detail || error.message || 'Login failed';
      set({ error: message, isLoading: false });
      return false;
    }
  },

  logout: async () => {
    await storage.removeItem('auth_token');
    set({
      user: null,
      token: null,
      isAuthenticated: false,
      error: null,
    });
  },

  loadUser: async () => {
    set({ isLoading: true });
    try {
      const token = await storage.getItem('auth_token');
      if (!token) {
        set({ isLoading: false, isAuthenticated: false });
        return;
      }

      const response = await authAPI.getMe();
      set({
        user: response.data,
        token,
        isAuthenticated: true,
        isLoading: false,
      });
    } catch (error) {
      await storage.removeItem('auth_token');
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
      });
    }
  },

  clearError: () => set({ error: null }),
}));
