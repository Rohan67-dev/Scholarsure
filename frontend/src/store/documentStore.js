import { create } from 'zustand';
import { documentService } from '../services/documentService';
import { verificationService } from '../services/verificationService';

export const useDocumentStore = create((set, get) => ({
  documents: [],
  selectedDocument: null,
  isLoading: false,
  error: null,

  fetchDocuments: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const res = await documentService.getDocuments(filters);
      set({ documents: res.data || [], isLoading: false });
      return res.data || [];
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  fetchDocumentById: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const res = await documentService.getDocumentById(id);
      set({ selectedDocument: res.data, isLoading: false });
      return res.data;
    } catch (err) {
      set({ isLoading: false, error: err.message });
      throw err;
    }
  },

  uploadDocument: async (payload) => {
    const res = await documentService.uploadDocument(payload);
    const created = res.data;
    set((state) => ({
      documents: [created, ...state.documents],
    }));
    return created;
  },

  replaceDocument: async (id, payload) => {
    const res = await documentService.replaceDocument(id, payload);
    const updated = res.data;
    set((state) => ({
      documents: state.documents.map((d) => (d.id === id ? updated : d)),
      selectedDocument: state.selectedDocument?.id === id ? updated : state.selectedDocument,
    }));
    return updated;
  },

  deleteDocument: async (id) => {
    await documentService.deleteDocument(id);
    set((state) => ({
      documents: state.documents.filter((d) => d.id !== id),
      selectedDocument: state.selectedDocument?.id === id ? null : state.selectedDocument,
    }));
  },

  recheckDocument: async (id) => {
    const res = await verificationService.verifyDocument(id);
    const updated = res.data;
    set((state) => ({
      documents: state.documents.map((d) => (d.id === id ? updated : d)),
      selectedDocument: state.selectedDocument?.id === id ? updated : state.selectedDocument,
    }));
    return updated;
  },

  clearError: () => set({ error: null }),
  getDocumentByIdSync: (id) => get().documents.find((d) => d.id === id) || null,
}));

