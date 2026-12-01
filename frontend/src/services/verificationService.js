import { API_CONFIG } from '../config/brand';
import { API_ENDPOINTS } from './api/endpoints';
import { httpClient } from './api/apiClient';
import { mockApi } from './api/mockApi';

export const verificationService = {
  async verifyDocument(id) {
    if (API_CONFIG.useMockApi) return mockApi.verifyDocument(id);
    return httpClient.post(API_ENDPOINTS.DOCUMENTS.VERIFY(id));
  },

  async getVerificationReport(id) {
    if (API_CONFIG.useMockApi) return mockApi.getVerificationReport(id);
    return httpClient.get(API_ENDPOINTS.DOCUMENTS.REPORT(id));
  },

  async compareDocuments(documentIds = []) {
    if (API_CONFIG.useMockApi) return mockApi.compareDocuments(documentIds);
    return httpClient.post(API_ENDPOINTS.DOCUMENTS.COMPARE, { documentIds });
  },

  async markComparisonReviewed(comparisonKey) {
    if (API_CONFIG.useMockApi) return mockApi.markComparisonReviewed(comparisonKey);
    return httpClient.post(`${API_ENDPOINTS.DOCUMENTS.COMPARE}/review`, { comparisonKey });
  },
};

