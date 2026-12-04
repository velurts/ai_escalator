import { cn } from '@/modules/shared/utils/cn';

export function LoadingSkeleton({ rows = 5, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn('space-y-3', className)}>
      {Array.from({ length: rows }).map((_, i) => (
        <div
          key={i}
          className="h-12 w-full animate-pulse rounded-[8px] bg-slate-200/70"
        />
      ))}
    </div>
  );
}
