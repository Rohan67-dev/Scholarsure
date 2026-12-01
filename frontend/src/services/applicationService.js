import { API_CONFIG } from '../config/brand';
import { API_ENDPOINTS } from './api/endpoints';
import { httpClient } from './api/apiClient';
import { mockApi } from './api/mockApi';

export const applicationService = {
  async getApplications() {
    if (API_CONFIG.useMockApi) return mockApi.getApplications();
    return httpClient.get(API_ENDPOINTS.APPLICATIONS.LIST);
  },

  async createApplication(payload) {
    if (API_CONFIG.useMockApi) return mockApi.createApplication(payload);
    return httpClient.post(API_ENDPOINTS.APPLICATIONS.CREATE, payload);
  },

  async getApplicationById(id) {
    if (API_CONFIG.useMockApi) return mockApi.getApplicationById(id);
    return httpClient.get(API_ENDPOINTS.APPLICATIONS.BY_ID(id));
  },

  async updateApplication(id, updates) {
    if (API_CONFIG.useMockApi) return mockApi.updateApplication(id, updates);
    return httpClient.patch(API_ENDPOINTS.APPLICATIONS.BY_ID(id), updates);
  },

  async deleteApplication(id) {
    if (API_CONFIG.useMockApi) return mockApi.deleteApplication(id);
    return httpClient.delete(API_ENDPOINTS.APPLICATIONS.BY_ID(id));
  },

  async getChecklist(applicationId) {
    if (API_CONFIG.useMockApi) return mockApi.getChecklist(applicationId);
    return httpClient.get(API_ENDPOINTS.APPLICATIONS.CHECKLIST(applicationId));
  },

  async updateChecklistItem(applicationId, itemId, updates) {
    if (API_CONFIG.useMockApi) {
      return mockApi.updateChecklistItem(applicationId, itemId, updates);
    }
    return httpClient.patch(
      API_ENDPOINTS.APPLICATIONS.CHECKLIST_ITEM(applicationId, itemId),
      updates
    );
  },
};

