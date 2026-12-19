import { API_CONFIG } from '@/config/apiConfig';
import { apiClient, resetApiUnauthorizedState } from './apiClient';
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
  orgs?: Array<{ id: number | string; name: string; isActive?: boolean }>;
  organizationName?: string;
  emails?: string[];
  mobile?: string | null;
  emailNotificationEnabled?: boolean;
  smsNotificationEnabled?: boolean;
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
    name: raw.name ?? raw.fullName,
    fullName: raw.fullName ?? raw.name ?? raw.username,
    username: raw.username,
    phone: raw.phone ?? raw.mobile ?? '',
    orgId: raw.orgId !== undefined ? (raw.orgId !== null ? String(raw.orgId) : null) : orgId || null,
    organizationId: orgId,
    organizationName:
      raw.organizationName ??
      raw.org?.name ??
      (mappedRole === 'Super Admin' ? 'Platform Global' : ''),
    ...(Array.isArray(raw.orgs)
      ? {
          orgs: raw.orgs.map((o) => ({
            id: String(o.id),
            name: o.name,
            isActive: Boolean(o.isActive ?? true),
          })),
        }
      : {}),
    emails: Array.isArray(raw.emails) ? raw.emails : [],
    mobile: raw.mobile ?? null,
    emailNotificationEnabled: Boolean(raw.emailNotificationEnabled),
    smsNotificationEnabled: Boolean(raw.smsNotificationEnabled),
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
      APIResponse<BackendUserPayload | { user: BackendUserPayload; token?: string }>
    >(API_CONFIG.endpoints.AUTH.login, credentials);

    resetApiUnauthorizedState();
    const payload = res.data.data;
    if ('user' in payload && payload.user) {
      return {
        user: mapBackendUser(payload.user),
        token: payload.token ?? 'cookie-session',
      };
    }

    return {
      user: mapBackendUser(payload as BackendUserPayload),
      token: 'cookie-session',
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
    resetApiUnauthorizedState();
    return mapBackendUser(res.data.data);
  },

  async changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
    const res = await apiClient.patch<APIResponse<{ message: string }>>(
      API_CONFIG.endpoints.AUTH.changePassword,
      payload
    );
    return res.data.data;
  },
};
