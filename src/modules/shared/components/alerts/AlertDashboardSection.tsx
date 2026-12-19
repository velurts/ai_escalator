import { useState } from 'react';
import { format } from 'date-fns';
import { AlertTriangle, Bell, ChevronRight, ShieldAlert } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import {
  AlertLocationCell,
  AlertSeverityBadge,
} from '@/modules/shared/components/alerts/AlertBadges';
import {
  ALERT_SEVERITY_BAR_STYLES,
  ALERT_SEVERITY_LABELS,
  ALERT_TYPES,
  ALERT_TYPE_LABELS,
} from '@/modules/shared/constants/alerts';
import { useAlerts, useAlertSummary } from '@/modules/shared/queries/alertQueries';
import { getAlertErrorMessage } from '@/modules/shared/services/alertService';
import type { AlertsPanelMode } from '@/modules/shared/pages/alerts/AlertsPage';
import type { AlertSeverity } from '@/modules/shared/types';
import { ROUTES } from '@/config/routes';

type RangeKey = '24h' | '7d' | '30d';

const RANGE_OPTIONS: Array<{ key: RangeKey; label: string; ms: number }> = [
  { key: '24h', label: '24h', ms: 24 * 60 * 60 * 1000 },
  { key: '7d', label: '7 days', ms: 7 * 24 * 60 * 60 * 1000 },
  { key: '30d', label: '30 days', ms: 30 * 24 * 60 * 60 * 1000 },
];

function buildRangeWindow(key: RangeKey) {
  const opt = RANGE_OPTIONS.find((o) => o.key === key) ?? RANGE_OPTIONS[1];
  const now = new Date();
  const start = new Date(now.getTime() - opt.ms);
  return {
    key,
    fromIso: start.toISOString(),
    toIso: now.toISOString(),
    fromDateParam: format(start, 'yyyy-MM-dd'),
    toDateParam: format(now, 'yyyy-MM-dd'),
  };
}

export function AlertDashboardSection({
  panelMode,
  fixedOrgId,
}: {
  panelMode: AlertsPanelMode;
  fixedOrgId?: string;
}) {
  const navigate = useNavigate();
  const [rangeWindow, setRangeWindow] = useState(() => buildRangeWindow('7d'));
  const { key: range, fromIso, toIso, fromDateParam, toDateParam } = rangeWindow;

  const alertsRoute =
    panelMode === 'super-admin'
      ? ROUTES.SUPER_ADMIN.ALERTS
      : panelMode === 'admin'
      ? ROUTES.ADMIN.ALERTS
      : ROUTES.USER.ALERTS;

  const canFilterPlace = panelMode === 'super-admin' || panelMode === 'admin';
  const orgParam = fixedOrgId ? { orgId: fixedOrgId } : {};

  const summaryQuery = useAlertSummary({ from: fromIso, to: toIso, ...orgParam });
  const recentQuery = useAlerts({ page: 1, limit: 5, from: fromIso, to: toIso, ...orgParam });

  const goToAlerts = (extra: Record<string, string> = {}) => {
    const params = new URLSearchParams({
      from: fromDateParam,
      to: toDateParam,
      ...(fixedOrgId ? { orgId: fixedOrgId } : {}),
      ...extra,
    });
    navigate(`${alertsRoute}?${params.toString()}`);
  };

  if (summaryQuery.isLoading && !summaryQuery.data) {
    return <LoadingSkeleton rows={5} />;
  }

  if (summaryQuery.isError) {
    return (
      <ErrorState
        message={getAlertErrorMessage(summaryQuery.error, 'Unable to load alert summary.')}
        onRetry={() => {
          void summaryQuery.refetch();
          void recentQuery.refetch();
        }}
      />
    );
  }

  const summary = summaryQuery.data;
  const total = summary?.total ?? 0;
  const bySeverity = summary?.bySeverity ?? { INFO: 0, WARNING: 0, CRITICAL: 0 };
  const byType = summary?.byType;
  const last24h = summary?.last24h ?? { total: 0, critical: 0 };
  const topPlaces = summary?.topPlaces ?? [];
  const recentAlerts = recentQuery.data?.items ?? [];

  const maxTypeCount = Math.max(
    1,
    ...ALERT_TYPES.map((t) => byType?.[t] ?? 0)
  );

  return (
    <section className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-base font-semibold text-slate-900">Alerts Overview</h2>
        <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-white p-1">
          {RANGE_OPTIONS.map((opt) => (
            <button
              key={opt.key}
              type="button"
              onClick={() => setRangeWindow(buildRangeWindow(opt.key))}
              className={`rounded-[6px] px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                range === opt.key
                  ? 'bg-[#123B32] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Primary KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          title={`Alerts (${RANGE_OPTIONS.find((o) => o.key === range)?.label})`}
          value={total}
          icon={<Bell className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => goToAlerts()}
        />
        <StatCard
          title="Critical (Last 24h)"
          value={last24h.critical}
          icon={<ShieldAlert className="h-5 w-5" />}
          accentColor="warning"
          onClick={() => goToAlerts({ severity: 'CRITICAL' })}
        />
        <StatCard
          title="Total (Last 24h)"
          value={last24h.total}
          icon={<AlertTriangle className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => {
            const now = new Date();
            const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
            navigate(
              `${alertsRoute}?from=${format(start, 'yyyy-MM-dd')}&to=${format(now, 'yyyy-MM-dd')}`
            );
          }}
        />
      </div>

      {/* Severity Breakdown */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {(['CRITICAL', 'WARNING', 'INFO'] as AlertSeverity[]).map((sev) => {
          const count = bySeverity[sev] ?? 0;
          const pct = total > 0 ? Math.round((count / total) * 100) : 0;
          return (
            <button
              key={sev}
              type="button"
              onClick={() => goToAlerts({ severity: sev })}
              className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 text-left transition hover:border-[#123B32]/40 hover:shadow-sm cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2">
                <AlertSeverityBadge severity={sev} />
                <span className="text-xs text-slate-500">{pct}%</span>
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900">{count}</p>
              <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className={`h-full rounded-full transition-all ${ALERT_SEVERITY_BAR_STYLES[sev]}`}
                  style={{ width: `${pct}%` }}
                />
              </div>
              <p className="mt-1.5 text-xs font-medium text-slate-600">
                {ALERT_SEVERITY_LABELS[sev]} alerts
              </p>
            </button>
          );
        })}
      </div>

      {/* By Type & Top 5 Locations */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">By Event Type</h3>
          <div className="space-y-2.5">
            {ALERT_TYPES.map((t) => {
              const count = byType?.[t] ?? 0;
              const width = total > 0 ? Math.round((count / maxTypeCount) * 100) : 0;
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => goToAlerts({ type: t })}
                  className="block w-full text-left group cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="truncate text-slate-700 group-hover:text-[#123B32]">
                      {ALERT_TYPE_LABELS[t]}
                    </span>
                    <span className="font-semibold text-slate-900 tabular-nums">{count}</span>
                  </div>
                  <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#16A36A] transition-all"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-900">Top 5 Locations</h3>
          {topPlaces.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-400">No alerts found</p>
          ) : (
            <div className="divide-y divide-[#E2E8F0]">
              {topPlaces.map((place) => (
                <div
                  key={place.id}
                  className="flex items-center justify-between gap-3 py-2.5 text-xs"
                >
                  {canFilterPlace ? (
                    <button
                      type="button"
                      onClick={() => goToAlerts({ placeId: place.id })}
                      className="flex min-w-0 items-center gap-2 text-left hover:text-[#123B32] cursor-pointer"
                    >
                      <AlertLocationCell name={place.name} type={place.type} />
                    </button>
                  ) : (
                    <AlertLocationCell name={place.name} type={place.type} />
                  )}
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 font-semibold text-slate-800 tabular-nums">
                    {place.count}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent Alerts */}
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-slate-900">Recent Alerts</h3>
          <Button variant="outline" size="sm" onClick={() => goToAlerts()}>
            View All
            <ChevronRight className="h-3.5 w-3.5" />
          </Button>
        </div>

        {recentQuery.isLoading && !recentQuery.data ? (
          <LoadingSkeleton rows={3} />
        ) : recentQuery.isError ? (
          <ErrorState
            message={getAlertErrorMessage(recentQuery.error, 'Unable to load recent alerts.')}
            onRetry={() => void recentQuery.refetch()}
          />
        ) : recentAlerts.length === 0 ? (
          <p className="py-6 text-center text-xs text-slate-400">No alerts found</p>
        ) : (
          <div className="divide-y divide-[#E2E8F0]">
            {recentAlerts.map((alert) => (
              <button
                key={alert.id}
                type="button"
                onClick={() => goToAlerts({ severity: alert.severity })}
                className="flex w-full flex-col gap-1.5 py-2.5 text-left transition hover:bg-slate-50 sm:flex-row sm:items-center sm:justify-between px-2 rounded-[6px] cursor-pointer"
              >
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <AlertSeverityBadge severity={alert.severity} />
                  <span
                    className="truncate max-w-[260px] text-xs font-medium text-slate-900"
                    title={alert.title || ALERT_TYPE_LABELS[alert.type]}
                  >
                    {alert.title || ALERT_TYPE_LABELS[alert.type]}
                  </span>
                  <AlertLocationCell name={alert.place?.name} type={alert.place?.type} />
                </div>
                <span className="text-xs font-medium text-slate-600 whitespace-nowrap" title={alert.occurredAt}>
                  {format(new Date(alert.occurredAt), 'dd MMM, HH:mm')}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
