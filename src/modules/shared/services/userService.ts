import { API_CONFIG } from '@/config/apiConfig';
import { apiClient } from './apiClient';
import type {
  APIResponse,
  CreateUserPayload,
  EntityStatus,
  ListQueryParams,
  PaginatedResponse,
  Pagination,
  ResetUserPasswordPayload,
  UpdateUserPayload,
  UpdateUserStatusPayload,
  User,
  UserAccessType,
  UserDetailsResponse,
  UserRoleName,
} from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface BackendUserOrganization {
  id: number | string;
  name: string;
  isActive?: boolean;
}

interface BackendUser {
  id: number | string;
  name: string;
  username: string;
  role?: string;
  orgId?: number | string | null;
  accessType?: UserAccessType | string;
  isActive?: boolean;
  lastLoginAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
  org?: BackendUserOrganization | null;
}

interface BackendUserListResponse {
  items: BackendUser[];
  pagination: Pagination;
}

export interface UserListParams {
  page?: number;
  limit?: number;
  pageSize?: number;
  orgId?: number | string;
  organizationId?: string;
  status?: 'all' | 'active' | 'inactive' | string;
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

function mapBackendUser(raw: BackendUser): User {
  const isActive = typeof raw.isActive === 'boolean' ? raw.isActive : true;
  const status: EntityStatus = isActive ? 'Active' : 'Inactive';
  const org = raw.org
    ? {
        id: String(raw.org.id),
        name: raw.org.name,
        isActive: typeof raw.org.isActive === 'boolean' ? raw.org.isActive : true,
      }
    : null;
  const resolvedOrgId =
    raw.orgId !== null && raw.orgId !== undefined
      ? String(raw.orgId)
      : org?.id ?? null;

  return {
    id: String(raw.id),
    name: raw.name,
    fullName: raw.name,
    username: raw.username,
    phone: '',
    orgId: resolvedOrgId,
    organizationId: resolvedOrgId ?? '',
    organizationName: org?.name ?? '',
    org,
    accessType: raw.accessType === 'SELECTED' ? 'SELECTED' : 'ALL',
    isActive,
    assignedSiteIds: [],
    assignedCameraIds: [],
    role: (raw.role ?? 'USER') as UserRoleName,
    permissions: [],
    status,
    createdAt: raw.createdAt ?? new Date().toISOString(),
    updatedAt: raw.updatedAt ?? raw.createdAt ?? new Date().toISOString(),
    lastLoginAt: raw.lastLoginAt ?? null,
  };
}

export function getUserErrorMessage(error: unknown, fallback: string): string {
  const normalized = normalizeApiError(error, fallback);
  switch (normalized.status) {
    case 400:
      return (
        normalized.message ||
        'Please check the user details and ensure all required fields are valid.'
      );
    case 401:
      return 'Your session has expired. Please log in again.';
    case 403:
      return 'You do not have permission to manage user accounts.';
    case 404:
      return 'The requested user account could not be found.';
    case 409:
      return normalized.message || 'A user with this username already exists.';
    case 500:
      return 'A server error occurred while processing the user request. Please try again.';
    default:
      return normalized.message || fallback;
  }
}

export const userService = {
  async getUsers(params?: UserListParams | ListQueryParams): Promise<PaginatedResponse<User>> {
    const query: Record<string, string | number> = {
      page: params?.page ?? 1,
      limit: (params as UserListParams | undefined)?.limit ?? params?.pageSize ?? 10,
      status: normalizeStatusParam(params?.status),
    };

    const rawOrgId =
      (params as UserListParams | undefined)?.orgId ?? params?.organizationId;
    if (rawOrgId !== undefined && rawOrgId !== null) {
      const orgStr = String(rawOrgId).trim();
      if (orgStr && orgStr.toUpperCase() !== 'ALL') {
        query.orgId = normalizeId(orgStr);
      }
    }

    const res = await apiClient.get<APIResponse<BackendUserListResponse>>(
      API_CONFIG.endpoints.USERS.list,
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
      items: (payload.items ?? []).map(mapBackendUser),
      page: pagination.page,
      pageSize: pagination.limit,
      total: pagination.total,
      totalPages: Math.max(1, pagination.totalPages),
    };
  },

  async list(params?: UserListParams | ListQueryParams): Promise<PaginatedResponse<User>> {
    return userService.getUsers(params);
  },

  async getUserById(id: string): Promise<UserDetailsResponse> {
    const res = await apiClient.get<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.details(id)
    );
    return mapBackendUser(res.data.data);
  },

  async createUser(payload: CreateUserPayload): Promise<User> {
    const body: CreateUserPayload = {
      name: payload.name.trim(),
      username: payload.username.trim().toLowerCase(),
      password: payload.password,
      orgId: normalizeId(payload.orgId),
      accessType: payload.accessType,
    };
    const res = await apiClient.post<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.create,
      body
    );
    return mapBackendUser(res.data.data);
  },

  async updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
    const body: UpdateUserPayload = {};
    if (payload.name !== undefined) {
      body.name = payload.name.trim();
    }
    if (payload.accessType !== undefined) {
      body.accessType = payload.accessType;
    }

    const res = await apiClient.patch<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.update(id),
      body
    );
    return mapBackendUser(res.data.data);
  },

  async updateUserStatus(id: string, payload: UpdateUserStatusPayload): Promise<User> {
    const res = await apiClient.patch<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.updateStatus(id),
      { isActive: payload.isActive }
    );
    return mapBackendUser(res.data.data);
  },

  async resetUserPassword(
    id: string,
    payload: ResetUserPasswordPayload
  ): Promise<{ message: string }> {
    const res = await apiClient.patch<APIResponse<{ message: string }>>(
      API_CONFIG.endpoints.USERS.resetPassword(id),
      { newPassword: payload.newPassword }
    );
    return res.data.data ?? { message: 'Password reset successfully.' };
  },
};
