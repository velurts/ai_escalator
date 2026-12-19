import React from 'react';
import { Card } from '@/modules/shared/components/ui/card';
import { cn } from '@/modules/shared/utils/cn';

interface StatCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: React.ReactNode;
  accentColor?: 'primary' | 'secondary' | 'accent' | 'danger' | 'warning';
  onClick?: () => void;
}

const ICON_BG_MAP = {
  primary: 'bg-[#123B32]/10 text-[#123B32]',
  secondary: 'bg-[#16A36A]/10 text-[#16A36A]',
  accent: 'bg-[#0EA5E9]/10 text-[#0EA5E9]',
  danger: 'bg-red-50 text-red-600',
  warning: 'bg-amber-50 text-amber-600',
};

export function StatCard({
  title,
  value,
  subtitle,
  icon,
  accentColor = 'primary',
  onClick,
}: StatCardProps) {
  return (
    <Card
      onClick={onClick}
      className={cn(
        'p-5 transition-all duration-200',
        onClick && 'cursor-pointer hover:-translate-y-0.5 hover:border-[#123B32]/40 hover:shadow-md'
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1.5">
          <p className="text-[13px] font-bold uppercase tracking-wide text-slate-700">{title}</p>
          <p className="text-3xl font-extrabold tracking-tight text-slate-900 tabular-nums">{value}</p>
          {subtitle && <p className="text-xs font-medium text-slate-600">{subtitle}</p>}
        </div>
        <div
          className={cn(
            'flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px]',
            ICON_BG_MAP[accentColor]
          )}
        >
          {icon}
        </div>
      </div>
    </Card>
  );
}
