import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import { withDataProvider } from './providers/dataProvider';
import type { Alert, AlertStatus, APIResponse, ListQueryParams, PaginatedResponse } from '@/modules/shared/types';

export interface UpdateAlertPayload {
  status: AlertStatus;
  actorName: string;
  notes?: string;
  assignedToUserId?: string;
  assignedToName?: string;
}

export const alertService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<Alert>> {
    return withDataProvider(
      () => mockHandlers.listAlerts(params),
      async () => {
        const res = await apiClient.get<APIResponse<PaginatedResponse<Alert>>>(
          API_CONFIG.endpoints.ALERTS.list,
          { params }
        );
        return res.data.data;
      }
    );
  },

  async updateStatus(id: string, payload: UpdateAlertPayload): Promise<Alert> {
    return withDataProvider(
      () => mockHandlers.updateAlertStatus(id, payload),
      async () => {
        const res = await apiClient.patch<APIResponse<Alert>>(
          API_CONFIG.endpoints.ALERTS.updateStatus(id),
          payload
        );
        return res.data.data;
      }
    );
  },
};
