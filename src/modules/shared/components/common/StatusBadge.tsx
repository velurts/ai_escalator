import { cn } from '@/modules/shared/utils/cn';

const STATUS_STYLES: Record<string, string> = {
  Active: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  ASSIGNED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  IN_STOCK: 'bg-sky-50 text-sky-700 border-sky-200',
  RETURNED: 'bg-amber-50 text-amber-700 border-amber-200',
  FAULTY: 'bg-red-50 text-red-700 border-red-200',
  Inactive: 'bg-slate-100 text-slate-600 border-slate-200',
  RETIRED: 'bg-slate-100 text-slate-600 border-slate-200',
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
            status === 'Active' || status === 'ASSIGNED'
              ? 'bg-emerald-500'
              : status === 'FAULTY'
              ? 'bg-red-500'
              : status === 'RETURNED'
              ? 'bg-amber-500'
              : status === 'IN_STOCK'
              ? 'bg-sky-500'
              : 'bg-slate-400'
          )}
        />
      )}
      {status}
    </span>
  );
}
