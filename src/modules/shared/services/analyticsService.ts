import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type {
  AdminDashboardData,
  APIResponse,
  CameraAnalytics,
  ListQueryParams,
  UserDashboardData,
} from '@/modules/shared/types';

export const analyticsService = {
  async getAdminDashboard(): Promise<AdminDashboardData> {
    return withDataProvider(
      () => mockHandlers.getAdminDashboard(),
      async () => {
        const res = await apiClient.get<APIResponse<AdminDashboardData>>(
          API_CONFIG.endpoints.ANALYTICS.dashboard
        );
        return res.data.data;
      }
    );
  },

  async getUserDashboard(organizationId?: string, assignedSiteIds?: string[]): Promise<UserDashboardData> {
    return withDataProvider(
      () => mockHandlers.getUserDashboard(organizationId, assignedSiteIds),
      async () => {
        const res = await apiClient.get<APIResponse<UserDashboardData>>(
          API_CONFIG.endpoints.ANALYTICS.userDashboard,
          { params: { organizationId, siteIds: assignedSiteIds?.join(',') } }
        );
        return res.data.data;
      }
    );
  },

  async getCameraAnalytics(params?: ListQueryParams): Promise<CameraAnalytics> {
    return withDataProvider(
      () => mockHandlers.getCameraAnalytics(params),
      async () => {
        const res = await apiClient.get<APIResponse<CameraAnalytics>>(
          API_CONFIG.endpoints.ANALYTICS.cameraAnalytics,
          { params }
        );
        return res.data.data;
      }
    );
  },
};
