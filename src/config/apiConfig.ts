import { env } from './env';

/**
 * Centralized Backend API Configuration.
 * All endpoint paths below are configurable defaults pending backend confirmation.
 * Update paths here when backend API documentation is finalized.
 */
export const API_CONFIG = {
  baseURL: env.apiBaseUrl,
  timeoutMs: 15000,
  endpoints: {
    AUTH: {
      login: '/auth/login', // pending backend confirmation
      logout: '/auth/logout', // pending backend confirmation
      currentUser: '/auth/me', // pending backend confirmation
      refreshToken: '/auth/refresh', // pending backend confirmation
    },
    ORGANIZATIONS: {
      list: '/organizations', // pending backend confirmation
      details: (id: string) => `/organizations/${id}`,
      create: '/organizations',
      update: (id: string) => `/organizations/${id}`,
      delete: (id: string) => `/organizations/${id}`,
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
    USERS: {
      list: '/users', // pending backend confirmation
      details: (id: string) => `/users/${id}`,
      create: '/users',
      update: (id: string) => `/users/${id}`,
      delete: (id: string) => `/users/${id}`,
      permissions: (id: string) => `/users/${id}/permissions`,
      roles: '/roles',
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
