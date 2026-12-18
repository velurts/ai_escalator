import { AlertTriangle } from 'lucide-react';
import { useHealthCheck } from '@/modules/shared/queries/healthQueries';

export function HealthBanner() {
  const { isError } = useHealthCheck();

  if (!isError) return null;

  return (
    <div
      role="alert"
      className="flex items-center justify-center gap-2 border-b border-red-200 bg-red-600 px-4 py-2 text-xs font-medium text-white animate-banner-in"
    >
      <AlertTriangle className="h-4 w-4 shrink-0" />
      <span>Server unavailable. Some features may not work until the backend reconnects.</span>
    </div>
  );
}
