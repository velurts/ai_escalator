import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type {
  APIResponse,
  Camera,
  CameraConnectionHistoryEntry,
  ListQueryParams,
  PaginatedResponse,
} from '@/modules/shared/types';

export const cameraService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<Camera>> {
    return withDataProvider(
      () => mockHandlers.listCameras(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<Camera>>>(
          API_CONFIG.endpoints.CAMERAS.list,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async getById(id: string): Promise<Camera> {
    return withDataProvider(
      () => mockHandlers.getCamera(id),
      async () => {
        const res = await apiClient.get<APIResponse<Camera>>(API_CONFIG.endpoints.CAMERAS.details(id));
        return res.data.data;
      }
    );
  },

  async create(payload: Omit<Camera, 'id' | 'createdAt'>): Promise<Camera> {
    return withDataProvider(
      () => mockHandlers.createCamera(payload),
      async () => {
        const res = await apiClient.post<APIResponse<Camera>>(
          API_CONFIG.endpoints.CAMERAS.create,
          payload
        );
        return res.data.data;
      }
    );
  },

  async update(id: string, payload: Partial<Camera>): Promise<Camera> {
    return withDataProvider(
      () => mockHandlers.updateCamera(id, payload),
      async () => {
        const res = await apiClient.put<APIResponse<Camera>>(
          API_CONFIG.endpoints.CAMERAS.update(id),
          payload
        );
        return res.data.data;
      }
    );
  },

  async delete(id: string): Promise<void> {
    return withDataProvider(
      () => mockHandlers.deleteCamera(id),
      async () => {
        await apiClient.delete(API_CONFIG.endpoints.CAMERAS.delete(id));
      }
    );
  },

  async getConnectionHistory(cameraId: string): Promise<CameraConnectionHistoryEntry[]> {
    return withDataProvider(
      () => mockHandlers.getCameraConnectionHistory(cameraId),
      async () => {
        const res = await apiClient.get<APIResponse<CameraConnectionHistoryEntry[]>>(
          API_CONFIG.endpoints.CAMERAS.connectionHistory(cameraId)
        );
        return res.data.data;
      }
    );
  },
};
