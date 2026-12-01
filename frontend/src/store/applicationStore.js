import { create } from 'zustand';
import { applicationService } from '../services/applicationService';

export const useApplicationStore = create((set) => ({
  applications: [],
  currentApplication: null,
  isLoading: false,
  error: null,

  fetchApplications: async () => {
    set({ isLoading: true, error: null });
    try {
      const res = await applicationService.getApplications();
      const list = res.data || [];
      set((state) => ({
        applications: list,
        currentApplication: state.currentApplication
          ? list.find((a) => a.id === state.currentApplication.id) || list[0] || null
          : list[0] || null,
        isLoading: false,
      }));
      return list;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  fetchApplicationById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await applicationService.getApplicationById(id);
      set({ currentApplication: res.data, isLoading: false });
      return res.data;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  createApplication: async (payload) => {
    set({ isLoading: true, error: null });
    try {
      const res = await applicationService.createApplication(payload);
      const created = res.data;
      set((state) => ({
        applications: [created, ...state.applications],
        currentApplication: created,
        isLoading: false,
      }));
      return created;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  deleteApplication: async (id) => {
    await applicationService.deleteApplication(id);
    set((state) => {
      const remaining = state.applications.filter((a) => a.id !== id);
      return {
        applications: remaining,
        currentApplication:
          state.currentApplication?.id === id ? remaining[0] || null : state.currentApplication,
      };
    });
  },

  updateChecklistItem: async (applicationId, itemId, updates) => {
    const res = await applicationService.updateChecklistItem(applicationId, itemId, updates);
    const updatedApp = res.data;
    set((state) => ({
      applications: state.applications.map((a) => (a.id === applicationId ? updatedApp : a)),
      currentApplication:
        state.currentApplication?.id === applicationId ? updatedApp : state.currentApplication,
    }));
    return updatedApp;
  },

  setCurrentApplication: (app) => set({ currentApplication: app }),
}));

