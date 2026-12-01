import { create } from 'zustand';
import { notificationService } from '../services/notificationService';

export const useNotificationStore = create((set) => ({
  notifications: [],
  isLoading: false,
  error: null,

  fetchNotifications: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await notificationService.getNotifications();
      set({ notifications: res.data || [], isLoading: false });
      return res.data || [];
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  markAsRead: async (id) => {
    await notificationService.markAsRead(id);
    set((state) => ({
      notifications: state.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  },

  markAllAsRead: async () => {
    await notificationService.markAllAsRead();
    set((state) => ({
      notifications: state.notifications.map((n) => ({ ...n, read: true })),
    }));
  },
}));

