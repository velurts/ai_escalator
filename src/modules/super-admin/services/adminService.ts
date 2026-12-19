import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from '@/modules/shared/services/apiClient';
import type {
  APIResponse,
  AdminAccount,
  EntityStatus,
  PaginatedResponse,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendAdminOrganization {
  id: number | string;
  name: string;
  isActive?: boolean;
}

interface BackendAdmin {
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
  organizations?: BackendAdminOrganization[];
}

interface BackendAdminListResponse {
  items: BackendAdmin[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface AdminListParams {
  page?: number;
  limit?: number;
  search?: string;
  status?: 'all' | 'active' | 'inactive' | string;
}

export interface CreateAdminPayload {
  name: string;
  username: string;
  password: string;
  orgIds: Array<number | string>;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}

export interface UpdateAdminPayload {
  name?: string;
  username?: string;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
}

export interface UpdateAdminOrganizationsPayload {
  orgIds: Array<number | string>;
}

export interface UpdateAdminStatusPayload {
  isActive: boolean;
}

function normalizeOrgIds(orgIds: Array<number | string>): Array<number | string> {
  const unique = Array.from(new Set(orgIds.map((id) => String(id).trim()).filter(Boolean)));
  return unique.map((id) => (/^\d+$/.test(id) ? Number(id) : id));
}

function normalizeEmails(emails?: string[]): string[] | undefined {
  if (emails === undefined) return undefined;
  return Array.from(
    new Set(emails.map((e) => e.trim().toLowerCase()).filter(Boolean))
  ).slice(0, 5);
}

function normalizeMobile(mobile?: string | null): string | null | undefined {
  if (mobile === undefined) return undefined;
  if (mobile === null) return null;
  const cleaned = mobile.replace(/[\s-]+/g, '').trim();
  return cleaned ? cleaned : null;
}

function mapBackendAdmin(raw: BackendAdmin): AdminAccount {
  const isActive = typeof raw.isActive === 'boolean' ? raw.isActive : true;
  const status: EntityStatus = isActive ? 'Active' : 'Inactive';

  return {
    id: String(raw.id),
    name: raw.name,
    username: raw.username,
    password: raw.password,
    role: raw.role ?? 'ADMIN',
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
    organizations: (raw.organizations ?? []).map((o) => ({
      id: String(o.id),
      name: o.name,
      isActive: typeof o.isActive === 'boolean' ? o.isActive : true,
    })),
  };
}

export function getAdminErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  switch (normalized.status) {
    case 400:
      return (
        normalized.message ||
        'Invalid input, organization selection, or inactive organization assignment.'
      );
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return (
        normalized.message ||
        'You do not have permission to perform this action or deactivate your own account.'
      );
    case 404:
      return normalized.message || 'Admin account or organization not found.';
    case 409:
      return normalized.message || 'Username is already taken.';
    case 500:
      return 'An internal server error occurred. Please try again later.';
    default:
      return normalized.message || fallback;
  }
}

export const adminService = {
  async getAdmins(params?: AdminListParams): Promise<PaginatedResponse<AdminAccount>> {
    const rawStatus = params?.status?.toLowerCase();
    const status =
      rawStatus === 'active' || rawStatus === 'inactive' ? rawStatus : 'all';

    const res = await apiClient.get<APIResponse<BackendAdminListResponse>>(
      API_CONFIG.endpoints.ADMINS.list,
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
      items: (data.items ?? []).map(mapBackendAdmin),
      page: data.pagination?.page ?? params?.page ?? 1,
      pageSize: data.pagination?.limit ?? params?.limit ?? 10,
      total: data.pagination?.total ?? 0,
      totalPages: Math.max(1, data.pagination?.totalPages ?? 1),
    };
  },

  async getAdminById(id: string): Promise<AdminAccount> {
    const res = await apiClient.get<APIResponse<BackendAdmin>>(
      API_CONFIG.endpoints.ADMINS.details(id)
    );
    return mapBackendAdmin(res.data.data);
  },

  async createAdmin(payload: CreateAdminPayload): Promise<AdminAccount> {
    const body: CreateAdminPayload = {
      name: payload.name.trim(),
      username: payload.username.trim().toLowerCase(),
      password: payload.password, // Do not trim password
      orgIds: normalizeOrgIds(payload.orgIds),
    };
    if (payload.emails !== undefined) body.emails = normalizeEmails(payload.emails);
    if (payload.mobile !== undefined) body.mobile = normalizeMobile(payload.mobile);
    if (payload.emailNotificationEnabled !== undefined) {
      body.emailNotificationEnabled = Boolean(payload.emailNotificationEnabled);
    }
    if (payload.smsNotificationEnabled !== undefined) {
      body.smsNotificationEnabled = Boolean(payload.smsNotificationEnabled);
    }

    const res = await apiClient.post<APIResponse<BackendAdmin>>(
      API_CONFIG.endpoints.ADMINS.create,
      body
    );
    return mapBackendAdmin(res.data.data);
  },

  async updateAdmin(id: string, payload: UpdateAdminPayload): Promise<AdminAccount> {
    const body: UpdateAdminPayload = {};
    if (payload.name !== undefined) body.name = payload.name.trim();
    if (payload.username !== undefined) body.username = payload.username.trim().toLowerCase();
    if (payload.emails !== undefined) body.emails = normalizeEmails(payload.emails);
    if (payload.mobile !== undefined) body.mobile = normalizeMobile(payload.mobile);
    if (payload.emailNotificationEnabled !== undefined) {
      body.emailNotificationEnabled = Boolean(payload.emailNotificationEnabled);
    }
    if (payload.smsNotificationEnabled !== undefined) {
      body.smsNotificationEnabled = Boolean(payload.smsNotificationEnabled);
    }

    const res = await apiClient.patch<APIResponse<BackendAdmin>>(
      API_CONFIG.endpoints.ADMINS.update(id),
      body
    );
    return mapBackendAdmin(res.data.data);
  },

  async updateAdminOrganizations(
    id: string,
    payload: UpdateAdminOrganizationsPayload
  ): Promise<AdminAccount> {
    const res = await apiClient.put<APIResponse<BackendAdmin>>(
      API_CONFIG.endpoints.ADMINS.updateOrganizations(id),
      { orgIds: normalizeOrgIds(payload.orgIds) }
    );
    return mapBackendAdmin(res.data.data);
  },

  async updateAdminStatus(
    id: string,
    payload: UpdateAdminStatusPayload
  ): Promise<AdminAccount> {
    const res = await apiClient.patch<APIResponse<BackendAdmin>>(
      API_CONFIG.endpoints.ADMINS.updateStatus(id),
      { isActive: Boolean(payload.isActive) }
    );
    return mapBackendAdmin(res.data.data);
  },

  async deleteAdmin(id: string): Promise<{ id: string }> {
    const res = await apiClient.delete<APIResponse<{ id: number | string }>>(
      API_CONFIG.endpoints.ADMINS.remove(id)
    );
    return { id: String(res.data.data?.id ?? id) };
  },
};
