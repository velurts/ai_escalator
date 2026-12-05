import { API_CONFIG } from '@/config/apiConfig';
import { mockHandlers } from '@/mocks/mockHandlers';
import { apiClient } from './apiClient';
import type {
  APIResponse,
  AuthSession,
  LoginCredentials,
  User,
  UserRoleName,
} from '@/modules/shared/types';

interface BackendUserPayload {
  id: number | string;
  name?: string;
  fullName?: string;
  username: string;
  role: string;
  orgId?: number | string | null;
  organizationId?: string;
  org?: { id: number | string; name: string } | null;
  organizationName?: string;
  phone?: string;
  assignedSiteIds?: string[];
  assignedCameraIds?: string[];
  permissions?: string[];
  status?: 'Active' | 'Inactive';
  createdAt?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

const ROLE_MAP: Record<string, UserRoleName> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  USER: 'Viewer',
  'Super Admin': 'Super Admin',
  Admin: 'Admin',
  'Customer Admin': 'Customer Admin',
  'Site Manager': 'Site Manager',
  Viewer: 'Viewer',
};

function mapBackendUser(raw: BackendUserPayload): User {
  const mappedRole: UserRoleName = ROLE_MAP[raw.role] ?? 'Viewer';
  const orgId =
    raw.organizationId ?? (raw.orgId !== null && raw.orgId !== undefined ? String(raw.orgId) : '');
  return {
    id: String(raw.id),
    fullName: raw.fullName ?? raw.name ?? raw.username,
    username: raw.username,
    phone: raw.phone ?? '',
    organizationId: orgId,
    organizationName:
      raw.organizationName ??
      raw.org?.name ??
      (mappedRole === 'Super Admin' ? 'Platform Global' : ''),
    role: mappedRole,
    assignedSiteIds: raw.assignedSiteIds ?? [],
    assignedCameraIds: raw.assignedCameraIds ?? [],
    permissions: raw.permissions ?? [],
    status: raw.status ?? 'Active',
    createdAt: raw.createdAt ?? new Date().toISOString(),
  };
}

export const authService = {
  async login(credentials: LoginCredentials): Promise<AuthSession> {
    const res = await apiClient.post<
      APIResponse<BackendUserPayload | { user: BackendUserPayload; token?: string; expiresAt?: string }>
    >(API_CONFIG.endpoints.AUTH.login, credentials);

    const payload = res.data.data;
    if ('user' in payload && payload.user) {
      return {
        user: mapBackendUser(payload.user),
        token: payload.token ?? 'cookie-session',
        expiresAt:
          payload.expiresAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      };
    }

    return {
      user: mapBackendUser(payload as BackendUserPayload),
      token: 'cookie-session',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
  },

  async logout(): Promise<{ message: string }> {
    const res = await apiClient.post<APIResponse<{ message: string }>>(
      API_CONFIG.endpoints.AUTH.logout
    );
    return res.data.data;
  },

  async getCurrentUser(): Promise<User> {
    const res = await apiClient.get<APIResponse<BackendUserPayload>>(
      API_CONFIG.endpoints.AUTH.currentUser
    );
    return mapBackendUser(res.data.data);
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    const res = await apiClient.patch<APIResponse<{ message: string }>>(
      API_CONFIG.endpoints.AUTH.changePassword,
      payload
    );
    return res.data.data;
  },

  async demoLogin(username: string): Promise<AuthSession> {
    try {
      return await authService.login({ username, password: 'password123' });
    } catch {
      return mockHandlers.login({ username, password: 'password123' });
    }
  },
};
