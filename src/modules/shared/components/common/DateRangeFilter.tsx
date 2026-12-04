import { Input } from '@/modules/shared/components/ui/input';

interface DateRangeFilterProps {
  startDate: string;
  endDate: string;
  onChange: (range: { startDate: string; endDate: string }) => void;
}

export function DateRangeFilter({ startDate, endDate, onChange }: DateRangeFilterProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500">From</span>
        <Input
          type="date"
          value={startDate}
          onChange={(e) => onChange({ startDate: e.target.value, endDate })}
          className="w-[140px]"
        />
      </div>
      <div className="flex items-center gap-1.5">
        <span className="text-xs text-slate-500">To</span>
        <Input
          type="date"
          value={endDate}
          onChange={(e) => onChange({ startDate, endDate: e.target.value })}
          className="w-[140px]"
        />
      </div>
    </div>
  );
}
