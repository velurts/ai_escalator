import { env } from './env';

/**
 * Centralized Backend API Configuration.
 * Lists only active backend endpoints; unimplemented modules render ComingSoon placeholders.
 */
export const API_CONFIG = {
  baseURL: import.meta.env.DEV ? '/' : env.apiBaseUrl,
  timeoutMs: 15000,
  endpoints: {
    HEALTH: {
      check: '/api/health',
    },
    AUTH: {
      login: '/api/auth/login',
      logout: '/api/auth/logout',
      currentUser: '/api/auth/me',
      changePassword: '/api/auth/password',
    },
    ORGANIZATIONS: {
      list: '/api/organizations',
      details: (id: string) => `/api/organizations/${id}`,
      create: '/api/organizations',
      update: (id: string) => `/api/organizations/${id}`,
      updateStatus: (id: string) => `/api/organizations/${id}/status`,
    },
    PLACES: {
      list: '/api/places',
      details: (id: string) => `/api/places/${id}`,
    },
    DEVICES: {
      list: '/api/devices',
      details: (id: string) => `/api/devices/${id}`,
      create: '/api/devices',
      update: (id: string) => `/api/devices/${id}`,
      assign: (id: string) => `/api/devices/${id}/assign`,
      reassign: (id: string) => `/api/devices/${id}/reassign`,
      returnOne: (id: string) => `/api/devices/${id}/return`,
      returnBulk: '/api/devices/return',
      updateStatus: (id: string) => `/api/devices/${id}/status`,
    },
    SUPER_ADMINS: {
      list: '/api/super-admins',
      details: (id: string) => `/api/super-admins/${id}`,
      create: '/api/super-admins',
      update: (id: string) => `/api/super-admins/${id}`,
      updateStatus: (id: string) => `/api/super-admins/${id}/status`,
    },
    ADMINS: {
      list: '/api/admins',
      details: (id: string) => `/api/admins/${id}`,
      create: '/api/admins',
      update: (id: string) => `/api/admins/${id}`,
      updateOrganizations: (id: string) => `/api/admins/${id}/organizations`,
      updateStatus: (id: string) => `/api/admins/${id}/status`,
    },
    USERS: {
      list: '/api/users',
      details: (id: string) => `/api/users/${id}`,
      create: '/api/users',
      update: (id: string) => `/api/users/${id}`,
      updateStatus: (id: string) => `/api/users/${id}/status`,
      resetPassword: (id: string) => `/api/users/${id}/password`,
      access: (id: string) => `/api/users/${id}/access`,
    },
  },
} as const;
