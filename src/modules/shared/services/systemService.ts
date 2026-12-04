import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type {
  AIIntegrationServiceStatus,
  APIResponse,
  AuditLogEntry,
  ListQueryParams,
  Notification,
  PaginatedResponse,
} from '@/modules/shared/types';

export const systemService = {
  async listNotifications(): Promise<Notification[]> {
    return withDataProvider(
      () => mockHandlers.listNotifications(),
      async () => {
        const res = await apiClient.get<APIResponse<Notification[]>>(
          API_CONFIG.endpoints.SYSTEM.notifications
        );
        return res.data.data;
      }
    );
  },

  async markNotificationRead(id: string): Promise<void> {
    return withDataProvider(
      () => mockHandlers.markNotificationRead(id),
      async () => {
        await apiClient.patch(API_CONFIG.endpoints.SYSTEM.markNotificationRead(id));
      }
    );
  },

  async markAllNotificationsRead(): Promise<void> {
    return withDataProvider(
      () => mockHandlers.markAllNotificationsRead(),
      async () => {
        await apiClient.post(`${API_CONFIG.endpoints.SYSTEM.notifications}/mark-all-read`);
      }
    );
  },

  async listAIIntegrationStatus(): Promise<AIIntegrationServiceStatus[]> {
    return withDataProvider(
      () => mockHandlers.listAIIntegrationStatus(),
      async () => {
        const res = await apiClient.get<APIResponse<AIIntegrationServiceStatus[]>>(
          API_CONFIG.endpoints.SYSTEM.aiIntegrationStatus
        );
        return res.data.data;
      }
    );
  },

  async listAuditLogs(params?: ListQueryParams): Promise<PaginatedResponse<AuditLogEntry>> {
    return withDataProvider(
      () => mockHandlers.listAuditLogs(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<AuditLogEntry>>>(
          API_CONFIG.endpoints.SYSTEM.auditLogs,
          { params }
        );
        return res.data.data;
      }
    );
  },
};
