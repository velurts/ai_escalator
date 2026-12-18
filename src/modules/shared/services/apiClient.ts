import axios, { type AxiosInstance, type InternalAxiosRequestConfig } from 'axios';
import { API_CONFIG } from '@/config/apiConfig';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

let accessTokenGetter: (() => string | null) | null = null;
let onUnauthorizedCallback: (() => void) | null = null;
let unauthorizedHandled = false;

const AUTH_401_SKIP_PATHS = [
  API_CONFIG.endpoints.AUTH.login,
  API_CONFIG.endpoints.AUTH.currentUser,
  API_CONFIG.endpoints.AUTH.logout,
];

function shouldSkipUnauthorizedRedirect(url?: string): boolean {
  if (!url) return false;
  return AUTH_401_SKIP_PATHS.some((skipPath) => url.includes(skipPath));
}

export function registerApiAuthHandlers(
  getToken: () => string | null,
  onUnauthorized: () => void
): void {
  accessTokenGetter = getToken;
  onUnauthorizedCallback = onUnauthorized;
}

export function resetApiUnauthorizedState(): void {
  unauthorizedHandled = false;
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
  if (token && token !== 'cookie-session' && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    const normalized = normalizeApiError(error);
    const requestUrl = error?.config?.url as string | undefined;

    if (
      normalized.status === 401 &&
      !shouldSkipUnauthorizedRedirect(requestUrl) &&
      !unauthorizedHandled &&
      onUnauthorizedCallback
    ) {
      unauthorizedHandled = true;
      onUnauthorizedCallback();
    }

    return Promise.reject(normalized);
  }
);
