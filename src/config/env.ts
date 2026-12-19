export const env = {
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL as string | undefined) || '/',
  appName: (import.meta.env.VITE_APP_NAME as string | undefined) || 'VisionGuard AI',
  pollingIntervalMs: Number(import.meta.env.VITE_POLLING_INTERVAL_MS || 15000),
} as const;
