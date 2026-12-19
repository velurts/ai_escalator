import { ArrowUpDown, MoveUpRight } from 'lucide-react';
import {
  ALERT_SEVERITY_LABELS,
  ALERT_SEVERITY_STYLES,
  ALERT_TYPE_LABELS,
} from '@/modules/shared/constants/alerts';
import type { AlertSeverity, AlertType, EquipmentType } from '@/modules/shared/types';

export function AlertSeverityBadge({ severity }: { severity: AlertSeverity }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[13px] font-bold whitespace-nowrap ${
        ALERT_SEVERITY_STYLES[severity] ?? 'bg-slate-100 text-slate-800 border-slate-200'
      }`}
    >
      {ALERT_SEVERITY_LABELS[severity] ?? severity}
    </span>
  );
}

export function AlertTypeLabel({ type }: { type: AlertType }) {
  const label = ALERT_TYPE_LABELS[type] ?? type;
  return (
    <span className="inline-block max-w-[200px] truncate text-[15px] font-medium text-slate-800" title={label}>
      {label}
    </span>
  );
}

export function AlertLocationCell({
  name,
  type,
}: {
  name?: string | null;
  type?: EquipmentType | null;
}) {
  if (!name) {
    return <span className="text-[14px] text-slate-500">—</span>;
  }

  return (
    <span className="inline-flex items-center gap-1.5 text-[15px] text-slate-800 min-w-0">
      {type === 'ESCALATOR' ? (
        <MoveUpRight className="h-3.5 w-3.5 shrink-0 text-emerald-600" aria-label="Escalator" />
      ) : (
        <ArrowUpDown className="h-3.5 w-3.5 shrink-0 text-sky-600" aria-label="Lift" />
      )}
      <span className="truncate max-w-[160px]" title={name}>
        {name}
      </span>
    </span>
  );
}
