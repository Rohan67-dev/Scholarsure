import { API_CONFIG } from '../config/brand';
import { API_ENDPOINTS } from './api/endpoints';
import { httpClient } from './api/apiClient';
import { mockApi } from './api/mockApi';

export const notificationService = {
  async getNotifications() {
    if (API_CONFIG.useMockApi) return mockApi.getNotifications();
    return httpClient.get(API_ENDPOINTS.NOTIFICATIONS.LIST);
  },

  async markAsRead(id) {
    if (API_CONFIG.useMockApi) return mockApi.markNotificationRead(id);
    return httpClient.patch(API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id));
  },

  async markAllAsRead() {
    if (API_CONFIG.useMockApi) return mockApi.markAllNotificationsRead();
    return httpClient.patch(API_ENDPOINTS.NOTIFICATIONS.MARK_ALL_READ);
  },
};

export const supportService = {
  async submitRequest(payload) {
    if (API_CONFIG.useMockApi) return mockApi.submitSupportRequest(payload);
    return httpClient.post(API_ENDPOINTS.SUPPORT.SUBMIT, payload);
  },
};

