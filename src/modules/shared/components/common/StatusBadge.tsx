import { cn } from '@/modules/shared/utils/cn';

const STATUS_STYLES: Record<string, string> = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Online: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Running: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Idle: 'bg-amber-50 text-amber-700 border-amber-200',
  Processing: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Healthy: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Resolved: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  Closed: 'bg-slate-100 text-slate-700 border-slate-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  Archived: 'bg-slate-100 text-slate-600 border-slate-200',
  Offline: 'bg-red-50 text-red-700 border-red-200',
  Error: 'bg-red-50 text-red-700 border-red-200',
  Connecting: 'bg-amber-50 text-amber-700 border-amber-200',
  Degraded: 'bg-amber-50 text-amber-700 border-amber-200',
  'Not Processing': 'bg-amber-50 text-amber-700 border-amber-200',
  Unknown: 'bg-slate-100 text-slate-600 border-slate-200',
  New: 'bg-sky-50 text-sky-700 border-sky-200',
  Acknowledged: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  Assigned: 'bg-violet-50 text-violet-700 border-violet-200',
  'In Progress': 'bg-amber-50 text-amber-700 border-amber-200',
};

interface StatusBadgeProps {
  status: string;
  showDot?: boolean;
  className?: string;
}

export function StatusBadge({ status, showDot = true, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap',
        style,
        className
      )}
    >
      {showDot && (
        <span
          className={cn(
            'h-1.5 w-1.5 rounded-full',
            status === 'Online' || status === 'Active' || status === 'Running' || status === 'Processing' || status === 'Healthy' || status === 'Resolved'
              ? 'bg-emerald-500'
              : status === 'Offline' || status === 'Error'
              ? 'bg-red-500'
              : status === 'Connecting' || status === 'Idle' || status === 'Degraded' || status === 'In Progress'
              ? 'bg-amber-500'
              : status === 'New'
              ? 'bg-sky-500'
              : 'bg-slate-400'
          )}
        />
      )}
      {status}
    </span>
  );
}
