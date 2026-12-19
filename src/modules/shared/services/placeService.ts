import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from './apiClient';
import type {
  APIResponse,
  EquipmentType,
  PaginatedResponse,
  Pagination,
  PlaceListParams,
  PlaceRecord,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendPlaceRecord {
  id: number | string;
  orgId: number | string;
  name: string;
  type: EquipmentType | string;
  address?: string | null;
  city?: string | null;
  status?: string;
  underMaintenance?: boolean;
  maintenanceSince?: string | null;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  activeDevices?: number;
  org?: {
    id: number | string;
    name: string;
    isActive?: boolean;
  };
}

interface BackendPlaceListResponse {
  items: BackendPlaceRecord[];
  pagination: Pagination;
}

function normalizeId(value: number | string): number | string {
  const trimmed = String(value).trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function normalizeStatusParam(status?: string): 'active' | 'inactive' | 'all' {
  if (!status) return 'all';
  const lower = status.toLowerCase();
  if (lower === 'active') return 'active';
  if (lower === 'inactive') return 'inactive';
  return 'all';
}

function mapPlace(raw: BackendPlaceRecord): PlaceRecord {
  return {
    id: String(raw.id),
    orgId: String(raw.orgId),
    name: raw.name,
    type: raw.type === 'ESCALATOR' ? 'ESCALATOR' : 'LIFT',
    address: raw.address ?? null,
    city: raw.city ?? null,
    status: raw.status ?? 'UNKNOWN',
    underMaintenance: Boolean(raw.underMaintenance),
    maintenanceSince: raw.maintenanceSince ?? null,
    isActive: typeof raw.isActive === 'boolean' ? raw.isActive : true,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
    activeDevices: raw.activeDevices ?? 0,
    org: {
      id: String(raw.org?.id ?? raw.orgId),
      name: raw.org?.name ?? '—',
      isActive: typeof raw.org?.isActive === 'boolean' ? raw.org.isActive : true,
    },
  };
}

export function getPlaceErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  switch (normalized.status) {
    case 400:
      return normalized.message || 'Invalid location filter or ID.';
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return normalized.message || 'You do not have permission to view locations.';
    case 404:
      return normalized.message || 'Place not found.';
    case 500:
      return 'A server error occurred while loading locations. Please try again.';
    default:
      return normalized.message || fallback;
  }
}

export const placeService = {
  async getPlaces(params?: PlaceListParams): Promise<PaginatedResponse<PlaceRecord>> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: Math.min(100, Math.max(1, params?.limit ?? 10)),
      status: normalizeStatusParam(params?.status),
    };

    if (params?.search?.trim()) {
      query.search = params.search.trim();
    }
    if (params?.orgId !== undefined && params.orgId !== null) {
      const orgStr = String(params.orgId).trim();
      if (orgStr && orgStr.toUpperCase() !== 'ALL') {
        query.orgId = normalizeId(orgStr);
      }
    }
    if (params?.type && params.type !== 'ALL') {
      query.type = params.type;
    }

    const res = await apiClient.get<APIResponse<BackendPlaceListResponse>>(
      API_CONFIG.endpoints.PLACES.list,
      { params: query }
    );
    const payload = res.data.data;
    const pagination = payload.pagination ?? {
      page: Number(query.page),
      limit: Number(query.limit),
      total: payload.items?.length ?? 0,
      totalPages: 1,
    };

    return {
      items: (payload.items ?? []).map(mapPlace),
      page: pagination.page,
      pageSize: pagination.limit,
      total: pagination.total,
      totalPages: Math.max(1, pagination.totalPages),
    };
  },

  async getAllPlaces(
    params?: Omit<PlaceListParams, 'page' | 'limit'>
  ): Promise<PlaceRecord[]> {
    const items: PlaceRecord[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const res = await placeService.getPlaces({ ...params, page, limit: 100 });
      items.push(...res.items);
      totalPages = res.totalPages;
      page += 1;
    } while (page <= totalPages);

    return items;
  },

  async getPlaceById(id: string): Promise<PlaceRecord> {
    const res = await apiClient.get<APIResponse<BackendPlaceRecord>>(
      API_CONFIG.endpoints.PLACES.details(id)
    );
    return mapPlace(res.data.data);
  },
};
