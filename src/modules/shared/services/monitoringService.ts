import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type { APIResponse, CameraStatus, ListQueryParams, LiveStreamInfo } from '@/modules/shared/types';

export const monitoringService = {
  async getCameraStatuses(params?: ListQueryParams): Promise<CameraStatus[]> {
    return withDataProvider(
      () => mockHandlers.getCameraStatuses(params),
      async () => {
        const res = await apiClient.get<APIResponse<CameraStatus[]>>(
          API_CONFIG.endpoints.MONITORING.cameraStatus,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async getLiveStream(cameraId: string): Promise<LiveStreamInfo> {
    return withDataProvider(
      () => mockHandlers.getLiveStream(cameraId),
      async () => {
        const res = await apiClient.get<APIResponse<LiveStreamInfo>>(
          API_CONFIG.endpoints.MONITORING.liveStream(cameraId)
        );
        return res.data.data;
      }
    );
  },
};
