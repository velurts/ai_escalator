import type { EquipmentType } from '@/modules/shared/types';
import { cn } from '@/modules/shared/utils/cn';

interface EquipmentBadgeProps {
  equipmentTypes?: EquipmentType[];
  equipmentType?: EquipmentType;
  className?: string;
}

export function EquipmentBadge({
  equipmentTypes,
  equipmentType,
  className,
}: EquipmentBadgeProps) {
  const types: EquipmentType[] = equipmentTypes?.length
    ? equipmentTypes
    : equipmentType
    ? [equipmentType]
    : [];

  if (!types.length) {
    return <span className="text-xs text-slate-400">â€”</span>;
  }

  const hasLift = types.includes('LIFT');
  const hasEscalator = types.includes('ESCALATOR');

  let label = 'Lift';
  let style = 'bg-blue-50 text-blue-700 border-blue-200';

  if (hasLift && hasEscalator) {
    label = 'Both (Lift & Escalator)';
    style = 'bg-purple-50 text-purple-700 border-purple-200';
  } else if (hasEscalator) {
    label = 'Escalator';
    style = 'bg-orange-50 text-orange-700 border-orange-200';
  }

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap',
        style,
        className
      )}
    >
      {label}
    </span>
  );
}
