import React, { useState } from 'react';
import { ChevronRight, RefreshCw } from 'lucide-react';
import { useIsFetching, useQueryClient } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

interface PageHeaderProps {
  title: string;
  description?: string;
  breadcrumbs?: BreadcrumbItem[];
  actions?: React.ReactNode;
  hideRefresh?: boolean;
}

export function PageHeader({
  title,
  description,
  breadcrumbs,
  actions,
  hideRefresh = false,
}: PageHeaderProps) {
  const queryClient = useQueryClient();
  const isFetching = useIsFetching();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await queryClient.invalidateQueries({ refetchType: 'active' });
    } finally {
      setIsRefreshing(false);
    }
  };

  const spinning = isRefreshing || isFetching > 0;

  return (
    <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="space-y-1.5">
        {breadcrumbs && breadcrumbs.length > 0 && (
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px] font-medium text-slate-500">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.label}>
                {idx > 0 && <ChevronRight className="h-4 w-4 text-slate-400" />}
                {crumb.to ? (
                  <Link to={crumb.to} className="hover:text-[#123B32] transition-colors">
                    {crumb.label}
                  </Link>
                ) : (
                  <span className="font-medium text-slate-700">{crumb.label}</span>
                )}
              </React.Fragment>
            ))}
          </nav>
        )}
        <h1 className="text-2xl font-semibold tracking-tight text-slate-800 sm:text-[26px]">{title}</h1>
        {description && <p className="text-sm font-normal text-slate-500">{description}</p>}
      </div>
      {(actions || !hideRefresh) && (
        <div className="flex flex-wrap items-center gap-3">
          {actions}
          {!hideRefresh && (
            <Button
              type="button"
              variant="default"
              size="sm"
              disabled={isRefreshing}
              aria-label="Refresh page data"
              onClick={() => void handleRefresh()}
            >
              <RefreshCw className={`h-4 w-4 ${spinning ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">Refresh</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
