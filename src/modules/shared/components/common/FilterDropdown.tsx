import { Select, type SelectOption } from '@/modules/shared/components/ui/select';
import { cn } from '@/modules/shared/utils/cn';

interface FilterDropdownProps {
  label?: string;
  value: string;
  onChange: (value: string) => void;
  options: SelectOption[];
  allLabel?: string;
  className?: string;
}

export function FilterDropdown({
  label,
  value,
  onChange,
  options,
  allLabel = 'All',
  className,
}: FilterDropdownProps) {
  const fullOptions: SelectOption[] = [{ label: allLabel, value: 'ALL' }, ...options];
  return (
    <div className={cn('flex flex-col gap-1', className)}>
      {label && <span className="text-[11px] font-medium text-slate-500">{label}</span>}
      <Select value={value} onChange={(e) => onChange(e.target.value)} options={fullOptions} />
    </div>
  );
}
