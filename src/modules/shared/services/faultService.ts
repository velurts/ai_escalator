import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type { APIResponse, DetectionEvent, Fault, ListQueryParams, PaginatedResponse } from '@/modules/shared/types';

export const faultService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<Fault>> {
    return withDataProvider(
      () => mockHandlers.listFaults(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<Fault>>>(
          API_CONFIG.endpoints.FAULTS.list,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async getById(id: string): Promise<Fault> {
    return withDataProvider(
      () => mockHandlers.getFault(id),
      async () => {
        const res = await apiClient.get<APIResponse<Fault>>(API_CONFIG.endpoints.FAULTS.details(id));
        return res.data.data;
      }
    );
  },

  async listDetectionHistory(params?: ListQueryParams): Promise<PaginatedResponse<DetectionEvent>> {
    return withDataProvider(
      () => mockHandlers.listDetectionHistory(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<DetectionEvent>>>(
          API_CONFIG.endpoints.FAULTS.history,
          { params }
        );
        return res.data.data;
      }
    );
  },
};
