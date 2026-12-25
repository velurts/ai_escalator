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
      remove: (id: string) => `/api/organizations/${id}`,
    },
    PLACES: {
      list: '/api/places',
      details: (id: string) => `/api/places/${id}`,
    },
    DEVICES: {
      list: '/api/devices',
      healthAnalytics: '/api/devices/health-analytics',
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
      remove: (id: string) => `/api/super-admins/${id}`,
    },
    ADMINS: {
      list: '/api/admins',
      details: (id: string) => `/api/admins/${id}`,
      create: '/api/admins',
      update: (id: string) => `/api/admins/${id}`,
      updateOrganizations: (id: string) => `/api/admins/${id}/organizations`,
      updateStatus: (id: string) => `/api/admins/${id}/status`,
      remove: (id: string) => `/api/admins/${id}`,
    },
    USERS: {
      list: '/api/users',
      details: (id: string) => `/api/users/${id}`,
      create: '/api/users',
      update: (id: string) => `/api/users/${id}`,
      updateStatus: (id: string) => `/api/users/${id}/status`,
      remove: (id: string) => `/api/users/${id}`,
      resetPassword: (id: string) => `/api/users/${id}/password`,
      access: (id: string) => `/api/users/${id}/access`,
    },
    ALERTS: {
      list: '/api/alerts',
      summary: '/api/alerts/summary',
      dailyCounts: '/api/alerts/daily-counts',
      details: (id: string | number) => `/api/alerts/${id}`,
      image: (id: string | number) => `/api/alerts/${id}/image`,
      video: (id: string | number) => `/api/alerts/${id}/video`,
    },
    MEDIA: {
      devices: '/api/media/devices',
      files: (deviceId: string | number) => `/api/media/devices/${deviceId}/files`,
      file: (deviceId: string | number, kind: 'image' | 'video', name: string, download = false) =>
        `/api/media/devices/${deviceId}/files/${kind}/${encodeURIComponent(name)}${download ? '?download=1' : ''}`,
    },
    DEVICE_COMMANDS: {
      create: (deviceId: string | number) => `/api/devices/${deviceId}/commands`,
      list: (deviceId: string | number) => `/api/devices/${deviceId}/commands`,
      details: (deviceId: string | number, requestId: string) =>
        `/api/devices/${deviceId}/commands/${encodeURIComponent(requestId)}`,
    },
  },
} as const;
