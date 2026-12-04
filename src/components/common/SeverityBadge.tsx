import type { SeverityLevel } from '@/types';
import { cn } from '@/utils/cn';

const SEVERITY_STYLES: Record<SeverityLevel, string> = {
  Critical: 'bg-red-50 text-red-700 border-red-200',
  Warning: 'bg-amber-50 text-amber-700 border-amber-200',
  Information: 'bg-sky-50 text-sky-700 border-sky-200',
};

export function SeverityBadge({ severity, className }: { severity: SeverityLevel; className?: string }) {
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        SEVERITY_STYLES[severity],
        className
      )}
    >
      {severity}
    </span>
  );
}
