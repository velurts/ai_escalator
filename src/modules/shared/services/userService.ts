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
  UpdateUserAccessPayload,
  UpdateUserPayload,
  UpdateUserStatusPayload,
  User,
  UserAccessConfig,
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
  password?: string;
  role?: string;
  orgId?: number | string | null;
  accessType?: UserAccessType | string;
  accessPlaces?: Array<{ id: number | string; name: string; type: 'LIFT' | 'ESCALATOR' | string }>;
  accessDevices?: Array<{
    id: number | string;
    name: string | null;
    serialNo: string;
    placeId: number | string;
    place?: { id: number | string; name: string; type: 'LIFT' | 'ESCALATOR' | string };
  }>;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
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

interface BackendUserAccessResponse {
  accessType: UserAccessType;
  places: Array<{ id: number | string; name: string; type: 'LIFT' | 'ESCALATOR' | string }>;
  devices: Array<{
    id: number | string;
    name: string;
    serialNo: string;
    placeId: number | string;
  }>;
}

export interface UserListParams {
  page?: number;
  limit?: number;
  pageSize?: number;
  search?: string;
  orgId?: number | string;
  organizationId?: string;
  status?: 'all' | 'active' | 'inactive' | string;
}

function normalizeId(value: number | string): number | string {
  const trimmed = String(value).trim();
  return /^\d+$/.test(trimmed) ? Number(trimmed) : trimmed;
}

function normalizeIdArray(values?: Array<number | string>): Array<number | string> {
  if (!values) return [];
  const unique = Array.from(new Set(values.map((v) => String(v).trim()).filter(Boolean)));
  return unique.map((v) => normalizeId(v));
}

function normalizeStatusParam(status?: string): 'active' | 'inactive' | 'all' {
  if (!status) return 'all';
  const lower = status.toLowerCase();
  if (lower === 'active') return 'active';
  if (lower === 'inactive') return 'inactive';
  return 'all';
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

const USER_ROLE_MAP: Record<string, UserRoleName> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  USER: 'User',
  'Super Admin': 'Super Admin',
  Admin: 'Admin',
  User: 'User',
};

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
    password: raw.password,
    phone: '',
    orgId: resolvedOrgId,
    organizationId: resolvedOrgId ?? '',
    organizationName: org?.name ?? '',
    org,
    accessType: raw.accessType === 'ALL' ? 'ALL' : 'SELECTED',
    accessPlaces: (raw.accessPlaces ?? []).map((p) => ({
      id: String(p.id),
      name: p.name,
      type: p.type === 'ESCALATOR' ? 'ESCALATOR' : 'LIFT',
    })),
    accessDevices: (raw.accessDevices ?? []).map((d) => ({
      id: String(d.id),
      name: d.name,
      serialNo: d.serialNo,
      placeId: String(d.placeId),
      ...(d.place
        ? {
            place: {
              id: String(d.place.id),
              name: d.place.name,
              type: d.place.type === 'ESCALATOR' ? 'ESCALATOR' : 'LIFT',
            },
          }
        : {}),
    })),
    emails: Array.isArray(raw.emails) ? raw.emails : [],
    mobile: raw.mobile ?? null,
    emailNotificationEnabled: Boolean(raw.emailNotificationEnabled),
    smsNotificationEnabled: Boolean(raw.smsNotificationEnabled),
    isActive,
    role: USER_ROLE_MAP[raw.role ?? 'USER'] ?? 'User',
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
      return normalized.message || 'You do not have permission to perform this action.';
    case 404:
      return normalized.message || 'The requested user account or organization could not be found.';
    case 409:
      return normalized.message || 'Username already taken.';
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

    const search = params?.search?.trim();
    if (search) {
      query.search = search;
    }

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

  async getAllUsersByOrg(orgId: string | number): Promise<User[]> {
    const items: User[] = [];
    let page = 1;
    let totalPages = 1;

    do {
      const response = await userService.getUsers({
        page,
        limit: 100,
        orgId,
        status: 'all',
      });
      items.push(...response.items);
      totalPages = response.totalPages;
      page += 1;
    } while (page <= totalPages);

    return items;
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
      password: payload.password, // Do not trim password
      orgId: normalizeId(payload.orgId),
    };
    if (payload.accessType !== undefined) {
      body.accessType = payload.accessType;
      if (payload.accessType === 'SELECTED') {
        body.placeIds = normalizeIdArray(payload.placeIds);
        body.deviceIds = normalizeIdArray(payload.deviceIds);
      }
    }
    if (payload.emails !== undefined) body.emails = normalizeEmails(payload.emails);
    if (payload.mobile !== undefined) body.mobile = normalizeMobile(payload.mobile);
    if (payload.emailNotificationEnabled !== undefined) {
      body.emailNotificationEnabled = Boolean(payload.emailNotificationEnabled);
    }
    if (payload.smsNotificationEnabled !== undefined) {
      body.smsNotificationEnabled = Boolean(payload.smsNotificationEnabled);
    }

    const res = await apiClient.post<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.create,
      body
    );
    return mapBackendUser(res.data.data);
  },

  async updateUser(id: string, payload: UpdateUserPayload): Promise<User> {
    const body: UpdateUserPayload = {};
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

    const res = await apiClient.patch<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.update(id),
      body
    );
    return mapBackendUser(res.data.data);
  },

  async updateUserStatus(id: string, payload: UpdateUserStatusPayload): Promise<User> {
    const res = await apiClient.patch<APIResponse<BackendUser>>(
      API_CONFIG.endpoints.USERS.updateStatus(id),
      { isActive: Boolean(payload.isActive) }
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

  async deleteUser(id: string): Promise<{ id: string }> {
    const res = await apiClient.delete<APIResponse<{ id: number | string }>>(
      API_CONFIG.endpoints.USERS.remove(id)
    );
    return { id: String(res.data.data?.id ?? id) };
  },

  async getUserAccess(id: string): Promise<UserAccessConfig> {
    const res = await apiClient.get<APIResponse<BackendUserAccessResponse>>(
      API_CONFIG.endpoints.USERS.access(id)
    );
    const data = res.data.data;
    return {
      accessType: data.accessType === 'ALL' ? 'ALL' : 'SELECTED',
      places: (data.places ?? []).map((p) => ({
        id: String(p.id),
        name: p.name,
        type: p.type === 'ESCALATOR' ? 'ESCALATOR' : 'LIFT',
      })),
      devices: (data.devices ?? []).map((d) => ({
        id: String(d.id),
        name: d.name,
        serialNo: d.serialNo,
        placeId: String(d.placeId),
      })),
    };
  },

  async updateUserAccess(
    id: string,
    payload: UpdateUserAccessPayload
  ): Promise<UserAccessConfig> {
    const body =
      payload.accessType === 'ALL'
        ? { accessType: 'ALL' as const }
        : {
            accessType: 'SELECTED' as const,
            placeIds: normalizeIdArray(payload.placeIds),
            deviceIds: normalizeIdArray(payload.deviceIds),
          };

    const res = await apiClient.put<APIResponse<BackendUserAccessResponse>>(
      API_CONFIG.endpoints.USERS.access(id),
      body
    );
    const data = res.data.data;
    return {
      accessType: data.accessType === 'ALL' ? 'ALL' : 'SELECTED',
      places: (data.places ?? []).map((p) => ({
        id: String(p.id),
        name: p.name,
        type: p.type === 'ESCALATOR' ? 'ESCALATOR' : 'LIFT',
      })),
      devices: (data.devices ?? []).map((d) => ({
        id: String(d.id),
        name: d.name,
        serialNo: d.serialNo,
        placeId: String(d.placeId),
      })),
    };
  },
};
