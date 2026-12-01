import { API_CONFIG } from '../config/brand';
import { API_ENDPOINTS } from './api/endpoints';
import { httpClient } from './api/apiClient';
import { mockApi } from './api/mockApi';

export const documentService = {
  async uploadDocument({ file, category, applicationId }) {
    if (API_CONFIG.useMockApi) {
      return mockApi.uploadDocument({ file, category, applicationId });
    }
    const formData = new FormData();
    formData.append('file', file);
    formData.append('category', category);
    if (applicationId) formData.append('applicationId', applicationId);
    return httpClient.post(API_ENDPOINTS.DOCUMENTS.UPLOAD, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  async getDocuments(filters = {}) {
    if (API_CONFIG.useMockApi) return mockApi.getDocuments(filters);
    return httpClient.get(API_ENDPOINTS.DOCUMENTS.LIST, { params: filters });
  },

  async getDocumentById(id) {
    if (API_CONFIG.useMockApi) return mockApi.getDocumentById(id);
    return httpClient.get(API_ENDPOINTS.DOCUMENTS.BY_ID(id));
  },

  async deleteDocument(id) {
    if (API_CONFIG.useMockApi) return mockApi.deleteDocument(id);
    return httpClient.delete(API_ENDPOINTS.DOCUMENTS.BY_ID(id));
  },

  async replaceDocument(id, { file }) {
    if (API_CONFIG.useMockApi) return mockApi.replaceDocument(id, { file });
    const formData = new FormData();
    formData.append('file', file);
    return httpClient.post(API_ENDPOINTS.DOCUMENTS.REPLACE(id), formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },

  async downloadDocument(id) {
    if (API_CONFIG.useMockApi) return mockApi.downloadDocument(id);
    return httpClient.get(API_ENDPOINTS.DOCUMENTS.DOWNLOAD(id));
  },
};

