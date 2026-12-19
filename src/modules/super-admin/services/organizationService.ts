import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from '@/modules/shared/services/apiClient';
import type {
  APIResponse,
  EntityStatus,
  EquipmentType,
  ListQueryParams,
  Organization,
  OrganizationPlace,
  PaginatedResponse,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendPlace {
  id: number | string;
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
}

interface BackendOrganization {
  id: number | string;
  name: string;
  isActive?: boolean;
  status?: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  placesCount?: number;
  totalPlaces?: number;
  totalUsers?: number;
  totalAdmins?: number;
  activeDevices?: number;
  counts?: {
    places?: number;
    users?: number;
    admins?: number;
    activeDevices?: number;
  };
  stats?: {
    totalPlaces?: number;
    totalUsers?: number;
    totalAdmins?: number;
    activeDevices?: number;
  };
  _count?: {
    places?: number;
    users?: number;
    devices?: number;
  };
  places?: BackendPlace[];
  createdAt?: string;
  updatedAt?: string;
}

interface BackendOrgListResponse {
  items: BackendOrganization[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CreateOrganizationPlacePayload {
  name: string;
  type: EquipmentType;
  address?: string | null;
  city?: string | null;
  isActive?: boolean;
}

export interface UpdateOrganizationPlacePayload {
  id?: number | string;
  name?: string;
  type?: EquipmentType;
  address?: string | null;
  city?: string | null;
  isActive?: boolean;
}

export interface CreateOrganizationPayload {
  name: string;
  places?: CreateOrganizationPlacePayload[];
}

export interface UpdateOrganizationPayload {
  name?: string;
  places?: UpdateOrganizationPlacePayload[];
  removePlaceIds?: Array<number | string>;
}

function normalizeId(id: number | string): number | string {
  const trimmed = String(id).trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function mapBackendPlace(raw: BackendPlace): OrganizationPlace {
  return {
    id: String(raw.id),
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
  };
}

function mapBackendOrganization(raw: BackendOrganization): Organization {
  const isActive =
    typeof raw.isActive === 'boolean'
      ? raw.isActive
      : raw.status !== 'Inactive' && raw.status !== 'inactive';
  const status: EntityStatus = isActive ? 'Active' : 'Inactive';
  const places = raw.places ? raw.places.map(mapBackendPlace) : undefined;

  return {
    id: String(raw.id),
    name: raw.name,
    contactPerson: raw.contactPerson ?? '—',
    phone: raw.phone ?? '—',
    address: raw.address ?? '—',
    status,
    isActive,
    placesCount: raw.placesCount,
    totalPlaces:
      raw.counts?.places ??
      raw.totalPlaces ??
      raw.stats?.totalPlaces ??
      raw._count?.places ??
      raw.placesCount,
    totalUsers:
      raw.counts?.users ?? raw.totalUsers ?? raw.stats?.totalUsers ?? raw._count?.users,
    totalAdmins: raw.counts?.admins ?? raw.totalAdmins ?? raw.stats?.totalAdmins,
    activeDevices:
      raw.counts?.activeDevices ??
      raw.activeDevices ??
      raw.stats?.activeDevices ??
      raw._count?.devices,
    places,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt,
  };
}

export function getOrganizationErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  switch (normalized.status) {
    case 400:
      return (
        normalized.message ||
        'Please check the organization and location fields and try again.'
      );
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to perform this action.';
    case 404:
      return 'Organization not found.';
    case 409:
      return (
        normalized.message ||
        'This change conflicts with existing organization or location rules.'
      );
    case 500:
      return 'A server error occurred. Please try again later.';
    default:
      return normalized.message || fallback;
  }
}

export const organizationService = {
  async list(params?: ListQueryParams): Promise<PaginatedResponse<Organization>> {
    const rawStatus = params?.status?.toLowerCase();
    const status =
      rawStatus === 'active' || rawStatus === 'inactive' ? rawStatus : 'all';

    const res = await apiClient.get<
      APIResponse<BackendOrgListResponse | PaginatedResponse<BackendOrganization>>
    >(API_CONFIG.endpoints.ORGANIZATIONS.list, {
      params: {
        page: params?.page ?? 1,
        limit: params?.pageSize ?? 10,
        status,
        ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
      },
    });

    const data = res.data.data;
    if ('pagination' in data && data.pagination) {
      return {
        items: (data.items ?? []).map(mapBackendOrganization),
        page: data.pagination.page,
        pageSize: data.pagination.limit,
        total: data.pagination.total,
        totalPages: Math.max(1, data.pagination.totalPages),
      };
    }

    const legacy = data as PaginatedResponse<BackendOrganization>;
    return {
      items: (legacy.items ?? []).map(mapBackendOrganization),
      page: legacy.page ?? 1,
      pageSize: legacy.pageSize ?? 10,
      total: legacy.total ?? 0,
      totalPages: Math.max(1, legacy.totalPages ?? 1),
    };
  },

  async listAll(params?: Omit<ListQueryParams, 'page' | 'pageSize'>): Promise<Organization[]> {
    const items: Organization[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const response = await organizationService.list({
        ...params,
        page,
        pageSize: 100,
      });
      items.push(...response.items);
      totalPages = response.totalPages;
      page += 1;
    } while (page <= totalPages);

    return items;
  },

  async getById(id: string): Promise<Organization> {
    const res = await apiClient.get<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.details(id)
    );
    return mapBackendOrganization(res.data.data);
  },

  async create(payload: CreateOrganizationPayload): Promise<Organization> {
    const body: CreateOrganizationPayload = {
      name: payload.name.trim(),
      ...(payload.places && payload.places.length > 0
        ? {
            places: payload.places.map((p) => ({
              name: p.name.trim(),
              type: p.type,
              ...(p.address !== undefined
                ? { address: p.address?.trim() ? p.address.trim() : null }
                : {}),
              ...(p.city !== undefined
                ? { city: p.city?.trim() ? p.city.trim() : null }
                : {}),
              ...(p.isActive !== undefined ? { isActive: p.isActive } : {}),
            })),
          }
        : {}),
    };

    const res = await apiClient.post<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.create,
      body
    );
    return mapBackendOrganization(res.data.data);
  },

  async update(id: string, payload: UpdateOrganizationPayload): Promise<Organization> {
    const body: UpdateOrganizationPayload = {};
    if (payload.name !== undefined) {
      body.name = payload.name.trim();
    }
    if (payload.places !== undefined) {
      body.places = payload.places.map((p) => ({
        ...(p.id !== undefined ? { id: normalizeId(p.id) } : {}),
        ...(p.name !== undefined ? { name: p.name.trim() } : {}),
        ...(p.type !== undefined ? { type: p.type } : {}),
        ...(p.address !== undefined
          ? { address: p.address?.trim() ? p.address.trim() : null }
          : {}),
        ...(p.city !== undefined
          ? { city: p.city?.trim() ? p.city.trim() : null }
          : {}),
        ...(p.isActive !== undefined ? { isActive: p.isActive } : {}),
      }));
    }
    if (payload.removePlaceIds !== undefined && payload.removePlaceIds.length > 0) {
      body.removePlaceIds = payload.removePlaceIds.map(normalizeId);
    }

    const res = await apiClient.patch<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.update(id),
      body
    );
    return mapBackendOrganization(res.data.data);
  },

  async updateStatus(id: string, isActive: boolean): Promise<Organization> {
    const res = await apiClient.patch<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.updateStatus(id),
      { isActive }
    );
    return mapBackendOrganization(res.data.data);
  },

  async remove(id: string): Promise<{ id: string }> {
    const res = await apiClient.delete<APIResponse<{ id: number | string }>>(
      API_CONFIG.endpoints.ORGANIZATIONS.remove(id)
    );
    return { id: String(res.data.data?.id ?? id) };
  },
};
