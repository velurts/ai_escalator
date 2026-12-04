import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type { APIResponse, ListQueryParams, PaginatedResponse, Role, User } from '@/modules/shared/types';

export const userService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<User>> {
    return withDataProvider(
      () => mockHandlers.listUsers(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<User>>>(
          API_CONFIG.endpoints.USERS.list,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async create(payload: Omit<User, 'id' | 'createdAt'>): Promise<User> {
    return withDataProvider(
      () => mockHandlers.createUser(payload),
      async () => {
        const res = await apiClient.post<APIResponse<User>>(API_CONFIG.endpoints.USERS.create, payload);
        return res.data.data;
      }
    );
  },

  async update(id: string, payload: Partial<User>): Promise<User> {
    return withDataProvider(
      () => mockHandlers.updateUser(id, payload),
      async () => {
        const res = await apiClient.put<APIResponse<User>>(API_CONFIG.endpoints.USERS.update(id), payload);
        return res.data.data;
      }
    );
  },

  async delete(id: string): Promise<void> {
    return withDataProvider(
      () => mockHandlers.deleteUser(id),
      async () => {
        await apiClient.delete(API_CONFIG.endpoints.USERS.delete(id));
      }
    );
  },

  async listRoles(): Promise<Role[]> {
    return withDataProvider(
      () => mockHandlers.listRoles(),
      async () => {
        const res = await apiClient.get<APIResponse<Role[]>>(API_CONFIG.endpoints.USERS.roles);
        return res.data.data;
      }
    );
  },
};
