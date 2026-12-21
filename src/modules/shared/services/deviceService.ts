import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from './apiClient';
import type {
  HealthAnalyticsItem,
  HealthAnalyticsParams,
  HealthAnalyticsRange,
  HealthAnalyticsResponse,
  MetricOhlc,
} from '@/modules/shared/types/deviceAnalytics';
import type {
  APIResponse,
  BulkReturnDevicesResponse,
  CreateDevicePayload,
  Device,
  DeviceAssignmentSummary,
  DeviceListParams,
  DeviceStatus,
  PaginatedResponse,
  Pagination,
  UpdateDevicePayload,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendDeviceAssignment {
  id: number | string;
  assignedAt: string;
  returnedAt?: string | null;
  returnReason?: string | null;
  org: {
    id: number | string;
    name: string;
  };
  place: {
    id: number | string;
    name: string;
    type: 'LIFT' | 'ESCALATOR' | string;
  };
}

interface BackendDevice {
  id: number | string;
  serialNo: string;
  name?: string | null;
  status: DeviceStatus;
  hasMic?: boolean;
  lastSeenAt?: string | null;
  lastHealthAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  streamUrl?: string | null;
  lastHealth?: Record<string, unknown> | null;
  currentAssignment?: BackendDeviceAssignment | null;
  lastAssignment?: BackendDeviceAssignment | null;
  assignments?: BackendDeviceAssignment[];
}

interface BackendDeviceListResponse {
  items: BackendDevice[];
  pagination: Pagination;
}

function normalizeId(value: number | string): number | string {
  const trimmed = String(value).trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function mapAssignment(raw: BackendDeviceAssignment): DeviceAssignmentSummary {
  return {
    id: String(raw.id),
    assignedAt: raw.assignedAt,
    returnedAt: raw.returnedAt ?? null,
    returnReason: raw.returnReason ?? null,
    org: {
      id: String(raw.org.id),
      name: raw.org.name,
    },
    place: {
      id: String(raw.place.id),
      name: raw.place.name,
      type: raw.place.type === 'ESCALATOR' ? 'ESCALATOR' : 'LIFT',
    },
  };
}

function mapDevice(raw: BackendDevice): Device {
  return {
    id: String(raw.id),
    serialNo: raw.serialNo,
    name: raw.name ?? null,
    status: raw.status,
    hasMic: Boolean(raw.hasMic),
    lastSeenAt: raw.lastSeenAt ?? null,
    lastHealthAt: raw.lastHealthAt ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
    ...(raw.streamUrl !== undefined ? { streamUrl: raw.streamUrl } : {}),
    ...(raw.lastHealth !== undefined ? { lastHealth: raw.lastHealth } : {}),
    currentAssignment: raw.currentAssignment ? mapAssignment(raw.currentAssignment) : null,
    ...(raw.lastAssignment !== undefined
      ? { lastAssignment: raw.lastAssignment ? mapAssignment(raw.lastAssignment) : null }
      : {}),
    ...(raw.assignments ? { assignments: raw.assignments.map(mapAssignment) } : {}),
  };
}

export function getDeviceErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  switch (normalized.status) {
    case 400:
      return normalized.message || 'Please check the device details and try again.';
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return normalized.message || 'You do not have permission to perform this device action.';
    case 404:
      return normalized.message || 'Device or location not found.';
    case 409:
      return (
        normalized.message ||
        'This action conflicts with the device status or an existing assignment.'
      );
    case 500:
      return 'A server error occurred while processing the device request. Please try again.';
    default:
      return normalized.message || fallback;
  }
}

export const deviceService = {
  async getDevices(params?: DeviceListParams): Promise<PaginatedResponse<Device>> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: params?.limit ?? 10,
      status: params?.status && params.status !== 'ALL' ? params.status : 'all',
    };

    if (params?.excludeStatus?.trim() && query.status === 'all') {
      query.excludeStatus = params.excludeStatus.trim();
    }

    if (params?.search?.trim()) {
      query.search = params.search.trim();
    }
    if (params?.orgId !== undefined && params.orgId !== null) {
      const orgStr = String(params.orgId).trim();
      if (orgStr && orgStr.toUpperCase() !== 'ALL') {
        query.orgId = normalizeId(orgStr);
      }
    }
    if (params?.placeId !== undefined && params.placeId !== null) {
      const placeStr = String(params.placeId).trim();
      if (placeStr && placeStr.toUpperCase() !== 'ALL') {
        query.placeId = normalizeId(placeStr);
      }
    }
    if (params?.placeType !== undefined && params.placeType !== null) {
      const typeStr = String(params.placeType).trim().toUpperCase();
      if (typeStr === 'LIFT' || typeStr === 'ESCALATOR') {
        query.placeType = typeStr;
      }
    }

    const res = await apiClient.get<APIResponse<BackendDeviceListResponse>>(
      API_CONFIG.endpoints.DEVICES.list,
      { params: query }
    );
    const data = res.data.data;
    const pagination = data.pagination ?? {
      page: Number(query.page),
      limit: Number(query.limit),
      total: data.items?.length ?? 0,
      totalPages: 1,
    };

    return {
      items: (data.items ?? []).map(mapDevice),
      page: pagination.page,
      pageSize: pagination.limit,
      total: pagination.total,
      totalPages: Math.max(1, pagination.totalPages),
    };
  },

  async getAllAssignedDevices(orgId: string | number): Promise<Device[]> {
    const items: Device[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const response = await deviceService.getDevices({
        page,
        limit: 100,
        orgId,
        status: 'ASSIGNED',
      });
      items.push(...response.items);
      totalPages = response.totalPages;
      page += 1;
    } while (page <= totalPages);

    return items;
  },

  async getDeviceById(id: string): Promise<Device> {
    const res = await apiClient.get<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.details(id)
    );
    return mapDevice(res.data.data);
  },

  async createDevice(payload: CreateDevicePayload): Promise<Device> {
    const body: CreateDevicePayload = {
      serialNo: payload.serialNo.trim(),
      hasMic: Boolean(payload.hasMic),
    };
    if (payload.name !== undefined) {
      body.name = payload.name?.trim() ? payload.name.trim() : null;
    }
    if (payload.streamUrl !== undefined) {
      body.streamUrl = payload.streamUrl?.trim() ? payload.streamUrl.trim() : null;
    }
    if (payload.placeId !== undefined && String(payload.placeId).trim() !== '') {
      body.placeId = normalizeId(payload.placeId);
      if (payload.orgId !== undefined && String(payload.orgId).trim() !== '') {
        body.orgId = normalizeId(payload.orgId);
      }
    }

    const res = await apiClient.post<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.create,
      body
    );
    return mapDevice(res.data.data);
  },

  async updateDevice(id: string, payload: UpdateDevicePayload): Promise<Device> {
    const body: UpdateDevicePayload = {};
    if (payload.serialNo !== undefined) body.serialNo = payload.serialNo.trim();
    if (payload.name !== undefined) {
      body.name = payload.name?.trim() ? payload.name.trim() : null;
    }
    if (payload.streamUrl !== undefined) {
      body.streamUrl = payload.streamUrl?.trim() ? payload.streamUrl.trim() : null;
    }
    if (payload.hasMic !== undefined) body.hasMic = Boolean(payload.hasMic);

    const res = await apiClient.patch<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.update(id),
      body
    );
    return mapDevice(res.data.data);
  },

  async assignDevice(id: string, placeId: number | string): Promise<Device> {
    const res = await apiClient.post<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.assign(id),
      { placeId: normalizeId(placeId) }
    );
    return mapDevice(res.data.data);
  },

  async reassignDevice(id: string, placeId: number | string): Promise<Device> {
    const res = await apiClient.post<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.reassign(id),
      { placeId: normalizeId(placeId) }
    );
    return mapDevice(res.data.data);
  },

  async returnDevice(id: string, reason?: string | null): Promise<Device> {
    const cleanedReason = reason?.trim() ? reason.trim() : null;
    const res = await apiClient.post<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.returnOne(id),
      cleanedReason !== null ? { reason: cleanedReason } : {}
    );
    return mapDevice(res.data.data);
  },

  async returnDevicesBulk(
    deviceIds: Array<number | string>,
    reason?: string | null
  ): Promise<BulkReturnDevicesResponse> {
    const uniqueIds = Array.from(
      new Set(deviceIds.map((v) => String(v).trim()).filter(Boolean))
    ).map((v) => normalizeId(v));
    const cleanedReason = reason?.trim() ? reason.trim() : null;

    const res = await apiClient.post<
      APIResponse<{ returnedCount: number; items: BackendDevice[] }>
    >(API_CONFIG.endpoints.DEVICES.returnBulk, {
      deviceIds: uniqueIds,
      ...(cleanedReason !== null ? { reason: cleanedReason } : {}),
    });

    return {
      returnedCount: res.data.data.returnedCount,
      items: (res.data.data.items ?? []).map(mapDevice),
    };
  },

  async updateDeviceStatus(id: string, status: DeviceStatus): Promise<Device> {
    const res = await apiClient.patch<APIResponse<BackendDevice>>(
      API_CONFIG.endpoints.DEVICES.updateStatus(id),
      { status }
    );
    return mapDevice(res.data.data);
  },

  async getHealthAnalytics(params?: HealthAnalyticsParams): Promise<HealthAnalyticsResponse> {
    const query: Record<string, string> = {
      range: params?.range ?? '7d',
    };
    if (params?.orgId) query.orgId = params.orgId;
    if (params?.placeId) query.placeId = params.placeId;
    if (params?.search?.trim()) query.search = params.search.trim();

    const res = await apiClient.get<
      APIResponse<{
        range: HealthAnalyticsRange;
        since: string | null;
        items: Array<{
          id: number | string;
          serialNo: string;
          name: string | null;
          status: DeviceStatus;
          org: { id: number | string; name: string } | null;
          place: { id: number | string; name: string; type: 'LIFT' | 'ESCALATOR' } | null;
          lastHealthAt: string | null;
          metrics: {
            temp: MetricOhlc | null;
            cpu: MetricOhlc | null;
            ram: MetricOhlc | null;
          };
        }>;
      }>
    >(API_CONFIG.endpoints.DEVICES.healthAnalytics, { params: query });

    const data = res.data.data;
    return {
      range: data.range,
      since: data.since,
      items: (data.items ?? []).map(
        (item): HealthAnalyticsItem => ({
          id: String(item.id),
          serialNo: item.serialNo,
          name: item.name ?? null,
          status: item.status,
          org: item.org ? { id: String(item.org.id), name: item.org.name } : null,
          place: item.place
            ? { id: String(item.place.id), name: item.place.name, type: item.place.type }
            : null,
          lastHealthAt: item.lastHealthAt ?? null,
          metrics: item.metrics,
        })
      ),
    };
  },
};
