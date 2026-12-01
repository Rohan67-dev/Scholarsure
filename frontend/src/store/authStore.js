import { create } from 'zustand';
import { authService } from '../services/authService';

export const useAuthStore = create((set, get) => ({
  user: null,
  token: null,
  isAuthenticated: false,
  isInitializing: true,
  isLoading: false,
  error: null,
  pendingAuth: null, // { identifier, purpose: 'register' | 'login' | 'forgot-password' }

  initializeAuth: async () => {
    set({ isInitializing: true, error: null });
    try {
      const res = await authService.getCurrentUser();
      if (res?.data?.user) {
        set({
          user: res.data.user,
          token: res.data.token,
          isAuthenticated: true,
          isInitializing: false,
        });
      } else {
        set({
          user: null,
          token: null,
          isAuthenticated: false,
          isInitializing: false,
        });
      }
    } catch {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isInitializing: false,
      });
    }
  },

  login: async (credentials) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.login(credentials);
      set({
        user: res.data.user,
        token: res.data.token,
        isAuthenticated: true,
        isLoading: false,
      });
      return res;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  demoLogin: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.demoLogin();
      set({
        user: res.data.user,
        token: res.data.token,
        isAuthenticated: true,
        isLoading: false,
      });
      return res;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  register: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.register(payload);
      set({
        isLoading: false,
        pendingAuth: {
          identifier: payload.mobile || payload.email,
          email: payload.email,
          mobile: payload.mobile,
          purpose: 'register',
        },
      });
      return res;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  setPendingAuth: (pendingAuth) => set({ pendingAuth }),

  verifyOtp: async (otp) => {
    const pending = get().pendingAuth;
    set({ isLoading: true, error: null });
    try {
      const res = await authService.verifyOtp({
        identifier: pending?.identifier || '',
        otp,
        purpose: pending?.purpose || 'register',
      });
      if (res.data?.user && res.data?.token) {
        set({
          user: res.data.user,
          token: res.data.token,
          isAuthenticated: true,
          isLoading: false,
          pendingAuth: null,
        });
      } else {
        set({ isLoading: false });
      }
      return res;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  updateProfile: async (updates) => {
    set({ isLoading: true, error: null });
    try {
      const res = await authService.updateProfile(updates);
      set({ user: res.data, isLoading: false });
      return res;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      await authService.logout();
    } finally {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        pendingAuth: null,
      });
    }
  },

  deleteAccount: async () => {
    set({ isLoading: true });
    try {
      await authService.deleteAccount();
    } finally {
      set({
        user: null,
        token: null,
        isAuthenticated: false,
        isLoading: false,
        pendingAuth: null,
      });
    }
  },
}));

