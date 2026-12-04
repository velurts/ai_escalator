export type DataMode = 'mock' | 'api';

export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || 'http://localhost:8000/api/v1',
  dataMode: ((import.meta.env.VITE_DATA_MODE as string | undefined) === 'api' ? 'api' : 'mock') as DataMode,
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || 'VisionGuard AI',
  pollingIntervalMs: Number(import.meta.env.VITE_POLLING_INTERVAL_MS || 15000),
} as const;
