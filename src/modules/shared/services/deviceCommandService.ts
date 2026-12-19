import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from '@/modules/shared/services/apiClient';
import type {
  APIResponse,
  CommandStatus,
  CommandType,
  DeviceCommand,
  DeviceCommandListParams,
  PaginatedResponse,
  Pagination,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendDeviceCommand {
  id: number | string;
  requestId: string;
  deviceId: number | string;
  command: CommandType;
  status: CommandStatus;
  step?: string | null;
  errorCode?: string | null;
  result?: Record<string, unknown> | null;
  requestedAt: string;
  respondedAt?: string | null;
  completedAt?: string | null;
  deadlineAt?: string | null;
}

interface BackendDeviceCommandListResponse {
  items: BackendDeviceCommand[];
  pagination: Pagination;
}

function mapBackendCommand(raw: BackendDeviceCommand): DeviceCommand {
  return {
    id: String(raw.id),
    requestId: raw.requestId,
    deviceId: String(raw.deviceId),
    command: raw.command,
    status: raw.status,
    step: raw.step ?? null,
    errorCode: raw.errorCode ?? null,
    ...(raw.result !== undefined ? { result: raw.result } : {}),
    requestedAt: raw.requestedAt,
    respondedAt: raw.respondedAt ?? null,
    completedAt: raw.completedAt ?? null,
    deadlineAt: raw.deadlineAt ?? null,
  };
}

export function getCommandConflictRequestId(error: unknown): string | null {
  const normalized = normalizeApiError(error);
  if (
    normalized.status === 409 &&
    normalized.data &&
    typeof normalized.data === 'object' &&
    'requestId' in normalized.data &&
    typeof (normalized.data as { requestId?: unknown }).requestId === 'string'
  ) {
    return (normalized.data as { requestId: string }).requestId;
  }
  return null;
}

export function getDeviceCommandErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  if (normalized.status === 503) {
    return 'Command service is unavailable, try again shortly';
  }
  if (normalized.status === 409) {
    return normalized.message || 'Command cannot be sent right now.';
  }
  return normalized.message || fallback;
}

export const deviceCommandService = {
  async createDeviceCommand(
    deviceId: string | number,
    command: CommandType
  ): Promise<DeviceCommand> {
    const res = await apiClient.post<APIResponse<BackendDeviceCommand>>(
      API_CONFIG.endpoints.DEVICE_COMMANDS.create(deviceId),
      { command }
    );
    return mapBackendCommand(res.data.data);
  },

  async getDeviceCommand(
    deviceId: string | number,
    requestId: string
  ): Promise<DeviceCommand> {
    const res = await apiClient.get<APIResponse<BackendDeviceCommand>>(
      API_CONFIG.endpoints.DEVICE_COMMANDS.details(deviceId, requestId)
    );
    return mapBackendCommand(res.data.data);
  },

  async listDeviceCommands(
    deviceId: string | number,
    params?: DeviceCommandListParams
  ): Promise<PaginatedResponse<DeviceCommand>> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 20,
    };
    if (params?.command) query.command = params.command;
    if (params?.status) query.status = params.status;

    const res = await apiClient.get<APIResponse<BackendDeviceCommandListResponse>>(
      API_CONFIG.endpoints.DEVICE_COMMANDS.list(deviceId),
      { params: query }
    );
    const data = res.data.data;
    return {
      items: (data.items ?? []).map(mapBackendCommand),
      total: data.pagination?.total ?? 0,
      page: data.pagination?.page ?? Number(query.page),
      pageSize: data.pagination?.limit ?? Number(query.limit),
      totalPages: data.pagination?.totalPages ?? 0,
    };
  },
};
