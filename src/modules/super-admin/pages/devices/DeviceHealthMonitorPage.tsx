import { useMemo, useState } from 'react';
import { BarChart3, List, RefreshCw, RotateCcw } from 'lucide-react';
import { DeviceHealthAnalytics } from '@/modules/shared/components/devices/DeviceHealthAnalytics';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { AlertLocationCell } from '@/modules/shared/components/alerts/AlertBadges';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { env } from '@/config/env';
import { ROUTES } from '@/config/routes';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { useDevices } from '@/modules/shared/queries/deviceQueries';
import { useAllPlaces } from '@/modules/shared/queries/placeQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import { useAllOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import type { Device } from '@/modules/shared/types';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';
import {
  DEVICE_STATUS_BADGE_CLASSES,
  DEVICE_STATUS_LABELS,
} from './deviceConstants';

function toNum(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function usageColor(pct: number): string {
  if (pct >= 85) return 'bg-red-500';
  if (pct >= 65) return 'bg-amber-500';
  return 'bg-[#16A36A]';
}

function tempColor(tempC: number): string {
  if (tempC >= 75) return 'bg-red-500';
  if (tempC >= 60) return 'bg-amber-500';
  return 'bg-[#16A36A]';
}

function formatUptime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  parts.push(`${mins}m`);
  return parts.join(' ');
}

function pillTone(raw: unknown): string {
  if (raw === true) return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (raw === false) return 'border-slate-200 bg-slate-100 text-slate-600';
  const s = String(raw ?? '').toLowerCase();
  if (['active', 'online', 'connected', 'ok', 'healthy', 'verified'].includes(s)) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }
  if (['not_verified', 'pending', 'warning', 'unknown'].includes(s)) {
    return 'border-amber-200 bg-amber-50 text-amber-800';
  }
  if (['inactive', 'offline', 'failed', 'error', 'disconnected'].includes(s)) {
    return 'border-red-200 bg-red-50 text-red-700';
  }
  return 'border-slate-200 bg-slate-100 text-slate-700';
}

function formatPillLabel(raw: unknown): string {
  if (typeof raw === 'boolean') return raw ? 'Configured' : 'Not configured';
  if (typeof raw !== 'string' || !raw.trim()) return '—';
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function MiniGauge({
  valueText,
  subtext,
  percent,
  barColor,
}: {
  valueText: string;
  subtext?: string;
  percent: number;
  barColor: string;
}) {
  return (
    <div className="min-w-[116px] space-y-1.5">
      <p className="text-[15px] font-extrabold text-slate-900 tabular-nums">{valueText}</p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/80">
        <div
          className={`h-full rounded-full transition-all duration-500 ${barColor}`}
          style={{ width: `${clampPct(percent)}%` }}
        />
      </div>
      {subtext && (
        <p className="text-[13px] font-semibold text-slate-600 tabular-nums whitespace-nowrap">
          {subtext}
        </p>
      )}
    </div>
  );
}

const POLL_INTERVAL =
  Number.isFinite(env.pollingIntervalMs) && env.pollingIntervalMs > 0
    ? env.pollingIntervalMs
    : 15000;

export function DeviceHealthMonitorPage({
  panelMode = 'super-admin',
  fixedOrgId,
}: {
  panelMode?: 'super-admin' | 'admin' | 'user';
  fixedOrgId?: string;
} = {}) {
  const navigate = useNavigate();
  const isAdminMode = panelMode === 'admin';
  const isUserMode = panelMode === 'user';
  const hideOrg = Boolean(fixedOrgId) || isUserMode;

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'list' | 'analytics'>('list');
  const debouncedSearch = useDebounce(search, 350);
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [placeFilter, setPlaceFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const effectiveOrgId = isUserMode
    ? undefined
    : fixedOrgId
    ? fixedOrgId
    : orgFilter !== 'ALL'
    ? orgFilter
    : undefined;

  const { data: orgs = [] } = useAllOrganizations({ status: 'all' }, !hideOrg);
  const { data: places = [] } = useAllPlaces(
    {
      orgId: effectiveOrgId,
      status: isUserMode ? 'active' : 'all',
    },
    isUserMode || !fixedOrgId || Boolean(effectiveOrgId)
  );

  const { data, isLoading, isFetching, isError, error, refetch } = useDevices(
    {
      page,
      limit: pageSize,
      status: isAdminMode || isUserMode ? 'ASSIGNED' : 'all',
      ...(debouncedSearch ? { search: debouncedSearch } : {}),
      ...(effectiveOrgId ? { orgId: effectiveOrgId } : {}),
      ...(placeFilter !== 'ALL' ? { placeId: placeFilter } : {}),
    },
    isUserMode || !fixedOrgId || Boolean(effectiveOrgId),
    {
      refetchInterval: POLL_INTERVAL,
      keepPrevious: true,
    }
  );

  const items = useMemo(() => data?.items ?? [], [data?.items]);
  const serialIndexMap = useMemo(() => {
    const start = ((data?.page ?? page) - 1) * (data?.pageSize ?? pageSize);
    return new Map(items.map((d, idx) => [d.id, start + idx + 1]));
  }, [items, data?.page, data?.pageSize, page]);

  const hasActiveFilters =
    Boolean(search.trim()) || (!hideOrg && orgFilter !== 'ALL') || placeFilter !== 'ALL';

  const resetFilters = () => {
    setSearch('');
    setOrgFilter('ALL');
    setPlaceFilter('ALL');
    setPage(1);
  };

  const columns: ColumnDef<Device>[] = [
    {
      key: 'sno',
      header: 'S.No',
      render: (d) => (
        <span className="text-[15px] font-semibold text-slate-700 tabular-nums">
          {serialIndexMap.get(d.id) ?? '—'}
        </span>
      ),
    },
    {
      key: 'device',
      header: 'Device',
      render: (d) => (
        <div className="min-w-[150px] space-y-1">
          <p className="text-[15px] font-bold text-slate-900">{d.name || '—'}</p>
          <p className="font-mono text-[13px] font-medium text-slate-600">{d.serialNo}</p>
          <span
            className={`inline-flex rounded-full px-2.5 py-0.5 text-[13px] font-bold ${
              DEVICE_STATUS_BADGE_CLASSES[d.status]
            }`}
          >
            {DEVICE_STATUS_LABELS[d.status]}
          </span>
        </div>
      ),
    },
    {
      key: 'location',
      header: isUserMode ? 'Location' : 'Organization / Location',
      render: (d) =>
        d.currentAssignment ? (
          <div className="min-w-[150px] space-y-0.5">
            {!isUserMode && (
              <p className="truncate max-w-[180px] text-[15px] font-semibold text-slate-900">
                {d.currentAssignment.org.name}
              </p>
            )}
            <AlertLocationCell
              name={d.currentAssignment.place.name}
              type={d.currentAssignment.place.type}
            />
          </div>
        ) : (
          <span className="text-[14px] text-slate-500">Unassigned</span>
        ),
    },
    {
      key: 'cpu',
      header: 'CPU',
      render: (d) => {
        const cpu = toNum(d.lastHealth?.cpu_percent);
        if (cpu === null) return <span className="text-[14px] text-slate-500">—</span>;
        return <MiniGauge valueText={`${cpu.toFixed(1)}%`} percent={cpu} barColor={usageColor(cpu)} />;
      },
    },
    {
      key: 'ram',
      header: 'RAM',
      render: (d) => {
        const pct = toNum(d.lastHealth?.ram_percent);
        const used = toNum(d.lastHealth?.ram_used_mb);
        const total = toNum(d.lastHealth?.ram_total_mb);
        if (pct === null) return <span className="text-[14px] text-slate-500">—</span>;
        return (
          <MiniGauge
            valueText={`${pct.toFixed(1)}%`}
            subtext={
              used !== null && total !== null
                ? `${used.toFixed(0)} / ${total.toFixed(0)} MB`
                : undefined
            }
            percent={pct}
            barColor={usageColor(pct)}
          />
        );
      },
    },
    {
      key: 'temp',
      header: 'Temp',
      render: (d) => {
        const temp = toNum(d.lastHealth?.cpu_temp_c);
        if (temp === null) return <span className="text-[14px] text-slate-500">—</span>;
        return (
          <MiniGauge
            valueText={`${temp.toFixed(1)} °C`}
            percent={temp}
            barColor={tempColor(temp)}
          />
        );
      },
    },
    {
      key: 'disk',
      header: 'Disk',
      render: (d) => {
        const pct = toNum(d.lastHealth?.disk_percent);
        const free = toNum(d.lastHealth?.disk_free_gb);
        if (pct === null) return <span className="text-[14px] text-slate-500">—</span>;
        return (
          <MiniGauge
            valueText={`${pct.toFixed(1)}%`}
            subtext={free !== null ? `${free.toFixed(2)} GB free` : undefined}
            percent={pct}
            barColor={usageColor(pct)}
          />
        );
      },
    },
    {
      key: 'uptime',
      header: 'Uptime',
      render: (d) => {
        const up = toNum(d.lastHealth?.uptime_seconds);
        if (up === null) return <span className="text-[14px] text-slate-500">—</span>;
        return (
          <span className="text-[15px] font-semibold text-slate-800 whitespace-nowrap tabular-nums">
            {formatUptime(up)}
          </span>
        );
      },
    },
    {
      key: 'services',
      header: 'App / Camera',
      render: (d) => {
        if (!d.lastHealth) return <span className="text-[14px] text-slate-500">No health data</span>;
        const app = d.lastHealth.application_service;
        const cam = d.lastHealth.camera_connection;
        const cfg = d.lastHealth.camera_configured;
        return (
          <div className="flex flex-col gap-1.5 min-w-[140px]">
            {app !== undefined && (
              <span
                className={`inline-flex w-fit rounded-full border px-2.5 py-0.5 text-[13px] font-bold ${pillTone(app)}`}
              >
                App: {formatPillLabel(app)}
              </span>
            )}
            {cam !== undefined && (
              <span
                className={`inline-flex w-fit rounded-full border px-2.5 py-0.5 text-[13px] font-bold ${pillTone(cam)}`}
              >
                {formatPillLabel(cam)}
              </span>
            )}
            {cfg !== undefined && (
              <span
                className={`inline-flex w-fit rounded-full border px-2.5 py-0.5 text-[13px] font-bold ${pillTone(cfg)}`}
              >
                {formatPillLabel(cfg)}
              </span>
            )}
          </div>
        );
      },
    },
    {
      key: 'lastHealthAt',
      header: 'Last Health',
      render: (d) => (
        <span
          className="text-[14px] text-slate-600 whitespace-nowrap"
          title={d.lastHealthAt ?? undefined}
        >
          {d.lastHealthAt ? formatRelativeTime(d.lastHealthAt) : 'No data'}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={isAdminMode || isUserMode ? 'Device Status' : 'Device Health Monitor'}
        hideRefresh
        breadcrumbs={[
          {
            label: 'Dashboard',
            to: isUserMode
              ? ROUTES.USER.DASHBOARD
              : isAdminMode
              ? ROUTES.ADMIN.DASHBOARD
              : ROUTES.SUPER_ADMIN.DASHBOARD,
          },
          { label: isAdminMode || isUserMode ? 'Device Status' : 'Device Health' },
        ]}
        actions={
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-[8px] border border-[#E2E8F0] bg-slate-50 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${viewMode === 'list' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <List className="h-3.5 w-3.5" />List
              </button>
              <button
                type="button"
                onClick={() => setViewMode('analytics')}
                className={`inline-flex items-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${viewMode === 'analytics' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'}`}
              >
                <BarChart3 className="h-3.5 w-3.5" />Analytics
              </button>
            </div>
            <Button type="button" variant="default" size="sm" disabled={isFetching} onClick={() => void refetch()}>
              <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />Refresh
            </Button>
          </div>
        }
      />

      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-1 flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search by serial or device name..."
              className="w-full sm:max-w-xs"
            />
            {!hideOrg && (
              <FilterDropdown
                value={orgFilter}
                onChange={(v) => {
                  setOrgFilter(v);
                  setPlaceFilter('ALL');
                  setPage(1);
                }}
                allLabel="All Organizations"
                options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                className="w-full sm:w-52"
              />
            )}
            <FilterDropdown
              value={placeFilter}
              onChange={(v) => {
                setPlaceFilter(v);
                setPage(1);
              }}
              allLabel="All Locations"
              options={places.map((p) => ({ label: p.name, value: p.id }))}
              className="w-full sm:w-52"
            />
          </div>

          {hasActiveFilters && (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>
      </div>

      {viewMode === 'analytics' ? (
        <DeviceHealthAnalytics panelMode={panelMode} search={debouncedSearch || undefined} orgId={effectiveOrgId} placeId={placeFilter} enabled={isUserMode || !fixedOrgId || Boolean(effectiveOrgId)} refetchInterval={POLL_INTERVAL} />
      ) : (
        <DataTable
          data={items}
          columns={columns}
          keyExtractor={(d) => d.id}
          isLoading={isLoading}
          isError={isError}
          errorMessage={getDeviceErrorMessage(error, 'Unable to load device health.')}
          onRetry={() => void refetch()}
          page={data?.page ?? page}
          pageSize={data?.pageSize ?? pageSize}
          total={data?.total ?? 0}
          totalPages={data?.totalPages ?? 1}
          onPageChange={setPage}
          emptyTitle={hasActiveFilters ? 'No devices match your filters' : 'No devices found'}
          onRowClick={(d) => navigate(isUserMode ? ROUTES.USER.CAMERA_DETAILS(d.id) : isAdminMode ? ROUTES.ADMIN.CAMERA_DETAILS(d.id) : ROUTES.SUPER_ADMIN.CAMERA_DETAILS(d.id))}
        />
      )}
    </div>
  );
}
