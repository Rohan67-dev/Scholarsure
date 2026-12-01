import axios from 'axios';
import { API_CONFIG } from '../../config/brand';

const httpClient = axios.create({
  baseURL: API_CONFIG.baseUrl,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

let authToken = null;

export function setApiAuthToken(token) {
  authToken = token || null;
}

httpClient.interceptors.request.use((config) => {
  if (authToken) {
    config.headers.Authorization = `Bearer ${authToken}`;
  }
  return config;
});

httpClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    const payload = error?.response?.data;
    const normalizedError = new Error(
      payload?.message || error?.message || 'Unable to reach the server. Please try again.'
    );
    normalizedError.errors = payload?.errors || {};
    normalizedError.status = error?.response?.status || 500;
    return Promise.reject(normalizedError);
  }
);

export { httpClient };

