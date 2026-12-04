import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type { APIResponse, AuthSession, LoginCredentials, User } from '@/modules/shared/types';

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    return withDataProvider(
      () => mockHandlers.login(credentials),
      async () => {
        const res = await apiClient.post<APIResponse<AuthSession>>(
          API_CONFIG.endpoints.AUTH.login,
          credentials
        );
        return res.data.data;
      }
    );
  },

  async logout(): Promise<void> {
    return withDataProvider(
      async () => undefined,
      async () => {
        await apiClient.post(API_CONFIG.endpoints.AUTH.logout);
      }
    );
  },

  async getCurrentUser(userId?: string): Promise<User> {
    return withDataProvider(
      () => mockHandlers.getCurrentUser(userId),
      async () => {
        const res = await apiClient.get<APIResponse<User>>(API_CONFIG.endpoints.AUTH.currentUser);
        return res.data.data;
      }
    );
  },
};
