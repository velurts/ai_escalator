import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from '@/modules/shared/services/apiClient';
import { withDataProvider } from '@/modules/shared/services/providers/dataProvider';
import type { APIResponse, ListQueryParams, Organization, PaginatedResponse } from '@/modules/shared/types';

export const organizationService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<Organization>> {
    return withDataProvider(
      () => mockHandlers.listOrganizations(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<Organization>>>(
          API_CONFIG.endpoints.ORGANIZATIONS.list,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async getById(id: string): Promise<Organization> {
    return withDataProvider(
      () => mockHandlers.getOrganization(id),
      async () => {
        const res = await apiClient.get<APIResponse<Organization>>(
          API_CONFIG.endpoints.ORGANIZATIONS.details(id)
        );
        return res.data.data;
      }
    );
  },

  async create(payload: Omit<Organization, 'id' | 'createdAt'>): Promise<Organization> {
    return withDataProvider(
      () => mockHandlers.createOrganization(payload),
      async () => {
        const res = await apiClient.post<APIResponse<Organization>>(
          API_CONFIG.endpoints.ORGANIZATIONS.create,
          payload
        );
        return res.data.data;
      }
    );
  },

  async update(id: string, payload: Partial<Organization>): Promise<Organization> {
    return withDataProvider(
      () => mockHandlers.updateOrganization(id, payload),
      async () => {
        const res = await apiClient.put<APIResponse<Organization>>(
          API_CONFIG.endpoints.ORGANIZATIONS.update(id),
          payload
        );
        return res.data.data;
      }
    );
  },

  async delete(id: string): Promise<void> {
    return withDataProvider(
      () => mockHandlers.deleteOrganization(id),
      async () => {
        await apiClient.delete(API_CONFIG.endpoints.ORGANIZATIONS.delete(id));
      }
    );
  },
};
