import { env } from '@/config/env';

export function isMockMode(): boolean {
  return env.dataMode === 'mock';
}

export async function withDataProvider<T>(
  mockFn: () => Promise<T>,
  apiFn: () => Promise<T>
): Promise<T> {
  if (isMockMode()) {
    return mockFn();
  }
  return apiFn();
}
