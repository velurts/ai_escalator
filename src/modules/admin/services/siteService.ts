import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from '@/modules/shared/services/apiClient';
import { withDataProvider } from '@/modules/shared/services/providers/dataProvider';
import type { APIResponse, ListQueryParams, PaginatedResponse, Site } from '@/modules/shared/types';

export const siteService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<Site>> {
    return withDataProvider(
      () => mockHandlers.listSites(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<Site>>>(
          API_CONFIG.endpoints.SITES.list,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async getById(id: string): Promise<Site> {
    return withDataProvider(
      () => mockHandlers.getSite(id),
      async () => {
        const res = await apiClient.get<APIResponse<Site>>(API_CONFIG.endpoints.SITES.details(id));
        return res.data.data;
      }
    );
  },

  async create(payload: Omit<Site, 'id' | 'createdAt' | 'cameraCount'>): Promise<Site> {
    return withDataProvider(
      () => mockHandlers.createSite(payload),
      async () => {
        const res = await apiClient.post<APIResponse<Site>>(API_CONFIG.endpoints.SITES.create, payload);
        return res.data.data;
      }
    );
  },

  async update(id: string, payload: Partial<Site>): Promise<Site> {
    return withDataProvider(
      () => mockHandlers.updateSite(id, payload),
      async () => {
        const res = await apiClient.put<APIResponse<Site>>(API_CONFIG.endpoints.SITES.update(id), payload);
        return res.data.data;
      }
    );
  },

  async delete(id: string): Promise<void> {
    return withDataProvider(
      () => mockHandlers.deleteSite(id),
      async () => {
        await apiClient.delete(API_CONFIG.endpoints.SITES.delete(id));
      }
    );
  },
};
