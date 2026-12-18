import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { API_CONFIG } from '@/config/apiConfig';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

let accessTokenGetter: (() => string | null) | null = null;
let onUnauthorizedCallback: (() => void) | null = null;

export function registerApiAuthHandlers(
  getToken: () => string | null,
  onUnauthorized: () => void
): void {
  accessTokenGetter = getToken;
  onUnauthorizedCallback = onUnauthorized;
}

export const apiClient: AxiosInstance = axios.create({
  baseURL: API_CONFIG.baseURL,
  timeout: API_CONFIG.timeoutMs,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

apiClient.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = accessTokenGetter ? accessTokenGetter() : null;
  if (token && token !== 'cookie-session' && !token.startsWith('mock-jwt-') && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const token = accessTokenGetter ? accessTokenGetter() : null;
    const isMockSession = Boolean(token && token.startsWith('mock-jwt-'));
    if (normalized.status === 401 && !isMockSession && onUnauthorizedCallback) {
      onUnauthorizedCallback();
    }
    return Promise.reject(normalized);
  }
);
