import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from './apiClient';
import type { APIResponse } from '@/modules/shared/types';

export interface HealthStatus {
  status: string;
  database: string;
  uptimeSeconds: number;
  timestamp: string;
}

export const healthService = {
  async checkHealth(): Promise<HealthStatus> {
    const res = await apiClient.get<APIResponse<HealthStatus>>(API_CONFIG.endpoints.HEALTH.check);
    return res.data.data;
  },
};
