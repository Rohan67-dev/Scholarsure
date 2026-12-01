import { API_CONFIG } from '../config/brand';
import { API_ENDPOINTS } from './api/endpoints';
import { httpClient, setApiAuthToken } from './api/apiClient';
import { mockApi } from './api/mockApi';

export const authService = {
  async register(payload) {
    if (API_CONFIG.useMockApi) return mockApi.register(payload);
    return httpClient.post(API_ENDPOINTS.AUTH.REGISTER, payload);
  },

  async login(payload) {
    const res = API_CONFIG.useMockApi
      ? await mockApi.login(payload)
      : await httpClient.post(API_ENDPOINTS.AUTH.LOGIN, payload);
    if (res?.data?.token) setApiAuthToken(res.data.token);
    return res;
  },

  async demoLogin() {
    if (API_CONFIG.useMockApi) {
      const res = await mockApi.demoLogin();
      if (res?.data?.token) setApiAuthToken(res.data.token);
      return res;
    }
    throw new Error('Demo login is available only in mock mode.');
  },

  async verifyOtp(payload) {
    const res = API_CONFIG.useMockApi
      ? await mockApi.verifyOtp(payload)
      : await httpClient.post(API_ENDPOINTS.AUTH.VERIFY_OTP, payload);
    if (res?.data?.token) setApiAuthToken(res.data.token);
    return res;
  },

  async resendOtp(payload) {
    if (API_CONFIG.useMockApi) return mockApi.resendOtp(payload);
    return httpClient.post(API_ENDPOINTS.AUTH.RESEND_OTP, payload);
  },

  async forgotPassword(payload) {
    if (API_CONFIG.useMockApi) return mockApi.forgotPassword(payload);
    return httpClient.post(API_ENDPOINTS.AUTH.FORGOT_PASSWORD, payload);
  },

  async resetPassword(payload) {
    if (API_CONFIG.useMockApi) return mockApi.resetPassword(payload);
    return httpClient.post(API_ENDPOINTS.AUTH.RESET_PASSWORD, payload);
  },

  async getCurrentUser() {
    const res = API_CONFIG.useMockApi
      ? await mockApi.getCurrentUser()
      : await httpClient.get(API_ENDPOINTS.AUTH.ME);
    if (res?.data?.token) setApiAuthToken(res.data.token);
    return res;
  },

  async logout() {
    setApiAuthToken(null);
    if (API_CONFIG.useMockApi) return mockApi.logout();
    return httpClient.post(API_ENDPOINTS.AUTH.LOGOUT);
  },

  async updateProfile(updates) {
    if (API_CONFIG.useMockApi) return mockApi.updateProfile(updates);
    return httpClient.patch(API_ENDPOINTS.AUTH.UPDATE_PROFILE, updates);
  },

  async changePassword(payload) {
    if (API_CONFIG.useMockApi) return mockApi.changePassword(payload);
    return httpClient.post(API_ENDPOINTS.AUTH.CHANGE_PASSWORD, payload);
  },

  async deleteAccount() {
    setApiAuthToken(null);
    if (API_CONFIG.useMockApi) return mockApi.deleteAccount();
    return httpClient.delete(API_ENDPOINTS.AUTH.DELETE_ACCOUNT);
  },

  async resetDemoData() {
    if (API_CONFIG.useMockApi) return mockApi.resetDemoData();
    return null;
  },
};

