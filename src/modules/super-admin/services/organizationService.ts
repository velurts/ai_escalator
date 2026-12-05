import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from '@/modules/shared/services/apiClient';
import type {
  APIResponse,
  EntityStatus,
  ListQueryParams,
  Organization,
  PaginatedResponse,
} from '@/modules/shared/types';

interface BackendOrganization {
  id: number | string;
  name: string;
  isActive?: boolean;
  status?: string;
  contactPerson?: string;
  phone?: string;
  address?: string;
  totalPlaces?: number;
  totalUsers?: number;
  totalAdmins?: number;
  activeDevices?: number;
  placesCount?: number;
  usersCount?: number;
  adminsCount?: number;
  activeDevicesCount?: number;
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
  createdAt?: string;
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

function mapBackendOrganization(raw: BackendOrganization): Organization {
  const isActive =
    typeof raw.isActive === 'boolean'
      ? raw.isActive
      : raw.status !== 'Inactive' && raw.status !== 'inactive';
  const status: EntityStatus = isActive ? 'Active' : 'Inactive';

  return {
    id: String(raw.id),
    name: raw.name,
    contactPerson: raw.contactPerson ?? '—',
    phone: raw.phone ?? '—',
    address: raw.address ?? '—',
    status,
    isActive,
    totalPlaces:
      raw.totalPlaces ?? raw.stats?.totalPlaces ?? raw._count?.places ?? raw.placesCount,
    totalUsers:
      raw.totalUsers ?? raw.stats?.totalUsers ?? raw._count?.users ?? raw.usersCount,
    totalAdmins: raw.totalAdmins ?? raw.stats?.totalAdmins ?? raw.adminsCount,
    activeDevices:
      raw.activeDevices ??
      raw.stats?.activeDevices ??
      raw.activeDevicesCount ??
      raw._count?.devices,
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export interface CreateOrganizationPayload {
  name: string;
}

export interface UpdateOrganizationPayload {
  name: string;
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

  async getById(id: string): Promise<Organization> {
    const res = await apiClient.get<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.details(id)
    );
    return mapBackendOrganization(res.data.data);
  },

  async create(payload: CreateOrganizationPayload): Promise<Organization> {
    const res = await apiClient.post<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.create,
      { name: payload.name.trim() }
    );
    return mapBackendOrganization(res.data.data);
  },

  async update(id: string, payload: UpdateOrganizationPayload): Promise<Organization> {
    const res = await apiClient.patch<APIResponse<BackendOrganization>>(
      API_CONFIG.endpoints.ORGANIZATIONS.update(id),
      { name: payload.name.trim() }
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

  async delete(id: string): Promise<void> {
    await apiClient.delete(API_CONFIG.endpoints.ORGANIZATIONS.delete(id));
  },
};
