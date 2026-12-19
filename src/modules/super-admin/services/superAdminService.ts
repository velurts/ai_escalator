import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from '@/modules/shared/services/apiClient';
import type {
  APIResponse,
  EntityStatus,
  PaginatedResponse,
  SuperAdmin,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendSuperAdmin {
  id: number | string;
  name: string;
  username: string;
  password?: string;
  role?: string;
  orgId?: number | string | null;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
}

interface BackendSuperAdminListResponse {
  items: BackendSuperAdmin[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface SuperAdminListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'active' | 'inactive' | string;
}

export interface CreateSuperAdminPayload {
  name: string;
  username: string;
  password: string;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}

export interface UpdateSuperAdminPayload {
  name?: string;
  username?: string;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}

export interface UpdateSuperAdminStatusPayload {
  isActive: boolean;
}

function mapBackendSuperAdmin(raw: BackendSuperAdmin): SuperAdmin {
  const isActive = typeof raw.isActive === 'boolean' ? raw.isActive : true;
  const status: EntityStatus = isActive ? 'Active' : 'Inactive';

  return {
    id: String(raw.id),
    name: raw.name,
    username: raw.username,
    password: raw.password,
    role: raw.role ?? 'SUPER_ADMIN',
    orgId: raw.orgId !== null && raw.orgId !== undefined ? String(raw.orgId) : null,
    emails: Array.isArray(raw.emails) ? raw.emails : [],
    mobile: raw.mobile ?? null,
    emailNotificationEnabled: Boolean(raw.emailNotificationEnabled),
    smsNotificationEnabled: Boolean(raw.smsNotificationEnabled),
    isActive,
    status,
    lastLoginAt: raw.lastLoginAt ?? null,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
  };
}

export function getSuperAdminErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  switch (normalized.status) {
    case 400:
      return normalized.message || 'Invalid input or query parameters.';
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return (
        normalized.message ||
        'You do not have permission to perform this action or deactivate your own account.'
      );
    case 404:
      return 'Super Admin account not found.';
    case 409:
      return (
        normalized.message ||
        'Username is already taken or at least one active Super Admin must remain.'
      );
    case 500:
      return 'An internal server error occurred. Please try again later.';
    default:
      return normalized.message || fallback;
  }
}

export const superAdminService = {
  async getSuperAdmins(params?: SuperAdminListParams): Promise<PaginatedResponse<SuperAdmin>> {
    const rawStatus = params?.status?.toLowerCase();
    const status =
      rawStatus === 'active' || rawStatus === 'inactive' ? rawStatus : 'all';

    const res = await apiClient.get<APIResponse<BackendSuperAdminListResponse>>(
      API_CONFIG.endpoints.SUPER_ADMINS.list,
      {
        params: {
          page: params?.page ?? 1,
          limit: params?.limit ?? 10,
          status,
          ...(params?.search?.trim() ? { search: params.search.trim() } : {}),
        },
      }
    );

    const data = res.data.data;
    return {
      items: (data.items ?? []).map(mapBackendSuperAdmin),
      page: data.pagination?.page ?? params?.page ?? 1,
      pageSize: data.pagination?.limit ?? params?.limit ?? 10,
      total: data.pagination?.total ?? 0,
      totalPages: Math.max(1, data.pagination?.totalPages ?? 1),
    };
  },

  async getSuperAdminById(id: string): Promise<SuperAdmin> {
    const res = await apiClient.get<APIResponse<BackendSuperAdmin>>(
      API_CONFIG.endpoints.SUPER_ADMINS.details(id)
    );
    return mapBackendSuperAdmin(res.data.data);
  },

  async createSuperAdmin(payload: CreateSuperAdminPayload): Promise<SuperAdmin> {
    const body: Record<string, unknown> = {
      name: payload.name.trim(),
      username: payload.username.trim().toLowerCase(),
      password: payload.password, // Do not trim password
    };
    if (payload.emails !== undefined) body.emails = payload.emails;
    if (payload.mobile !== undefined) body.mobile = payload.mobile;
    if (payload.emailNotificationEnabled !== undefined) {
      body.emailNotificationEnabled = payload.emailNotificationEnabled;
    }
    if (payload.smsNotificationEnabled !== undefined) {
      body.smsNotificationEnabled = payload.smsNotificationEnabled;
    }
    const res = await apiClient.post<APIResponse<BackendSuperAdmin>>(
      API_CONFIG.endpoints.SUPER_ADMINS.create,
      body
    );
    return mapBackendSuperAdmin(res.data.data);
  },

  async updateSuperAdmin(id: string, payload: UpdateSuperAdminPayload): Promise<SuperAdmin> {
    const body: UpdateSuperAdminPayload = {};
    if (payload.name !== undefined) body.name = payload.name.trim();
    if (payload.username !== undefined) body.username = payload.username.trim().toLowerCase();
    if (payload.emails !== undefined) body.emails = payload.emails;
    if (payload.mobile !== undefined) body.mobile = payload.mobile;
    if (payload.emailNotificationEnabled !== undefined) {
      body.emailNotificationEnabled = payload.emailNotificationEnabled;
    }
    if (payload.smsNotificationEnabled !== undefined) {
      body.smsNotificationEnabled = payload.smsNotificationEnabled;
    }

    const res = await apiClient.patch<APIResponse<BackendSuperAdmin>>(
      API_CONFIG.endpoints.SUPER_ADMINS.update(id),
      body
    );
    return mapBackendSuperAdmin(res.data.data);
  },

  async updateSuperAdminStatus(
    id: string,
    payload: UpdateSuperAdminStatusPayload
  ): Promise<SuperAdmin> {
    const res = await apiClient.patch<APIResponse<BackendSuperAdmin>>(
      API_CONFIG.endpoints.SUPER_ADMINS.updateStatus(id),
      { isActive: Boolean(payload.isActive) }
    );
    return mapBackendSuperAdmin(res.data.data);
  },

  async deleteSuperAdmin(id: string): Promise<{ id: string }> {
    const res = await apiClient.delete<APIResponse<{ id: number | string }>>(
      API_CONFIG.endpoints.SUPER_ADMINS.remove(id)
    );
    return { id: String(res.data.data?.id ?? id) };
  },
};
