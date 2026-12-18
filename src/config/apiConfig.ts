import { env } from './env';

/**
 * Centralized Backend API Configuration.
 * All endpoint paths below are configurable defaults pending backend confirmation.
 * Update paths here when backend API documentation is finalized.
 */
export const API_CONFIG = {
  baseURL: import.meta.env.DEV ? '/' : env.apiBaseUrl,
  timeoutMs: 15000,
  endpoints: {
    AUTH: {
      login: '/api/auth/login',
      logout: '/api/auth/logout',
      currentUser: '/api/auth/me',
      changePassword: '/api/auth/password',
      refreshToken: '/api/auth/refresh',
    },
    ORGANIZATIONS: {
      list: '/api/organizations',
      details: (id: string) => `/api/organizations/${id}`,
      create: '/api/organizations',
      update: (id: string) => `/api/organizations/${id}`,
      updateStatus: (id: string) => `/api/organizations/${id}/status`,
      delete: (id: string) => `/api/organizations/${id}`,
    },
    SITES: {
      list: '/sites', // pending backend confirmation
      details: (id: string) => `/sites/${id}`,
      create: '/sites',
      update: (id: string) => `/sites/${id}`,
      delete: (id: string) => `/sites/${id}`,
    },
    CAMERAS: {
      list: '/cameras', // pending backend confirmation
      details: (id: string) => `/cameras/${id}`,
      create: '/cameras',
      update: (id: string) => `/cameras/${id}`,
      delete: (id: string) => `/cameras/${id}`,
      status: (id: string) => `/cameras/${id}/status`,
      assignment: (id: string) => `/cameras/${id}/assignment`,
      connectionHistory: (id: string) => `/cameras/${id}/connection-history`,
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
    MONITORING: {
      liveStream: (cameraId: string) => `/monitoring/cameras/${cameraId}/stream`, // pending backend confirmation
      cameraStatus: '/monitoring/camera-status',
      monitoringSummary: '/monitoring/summary',
    },
    FAULTS: {
      list: '/faults', // pending backend confirmation
      details: (id: string) => `/faults/${id}`,
      history: '/faults/history',
    },
    ALERTS: {
      list: '/alerts', // pending backend confirmation
      details: (id: string) => `/alerts/${id}`,
      acknowledge: (id: string) => `/alerts/${id}/acknowledge`,
      assign: (id: string) => `/alerts/${id}/assign`,
      updateStatus: (id: string) => `/alerts/${id}/status`,
      resolve: (id: string) => `/alerts/${id}/resolve`,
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
    ANALYTICS: {
      dashboard: '/analytics/dashboard', // pending backend confirmation
      userDashboard: '/analytics/user-dashboard',
      cameraAnalytics: '/analytics/cameras',
      faultAnalytics: '/analytics/faults',
      alertAnalytics: '/analytics/alerts',
    },
    REPORTS: {
      cameraReport: '/reports/cameras', // pending backend confirmation
      faultReport: '/reports/faults',
      alertReport: '/reports/alerts',
      siteReport: '/reports/sites',
    },
    SYSTEM: {
      aiIntegrationStatus: '/system/ai-integration', // pending backend confirmation
      auditLogs: '/system/audit-logs',
      notifications: '/notifications',
      markNotificationRead: (id: string) => `/notifications/${id}/read`,
    },
  },
} as const;
