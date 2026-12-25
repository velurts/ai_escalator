import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ImageIcon, RotateCcw, VideoIcon } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Input } from '@/modules/shared/components/ui/input';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import {
  AlertLocationCell,
  AlertSeverityBadge,
  AlertTypeLabel,
} from '@/modules/shared/components/alerts/AlertBadges';
import { AlertDetailDialog } from '@/modules/shared/components/alerts/AlertDetailDialog';
import {
  ALERT_SEVERITIES,
  ALERT_SEVERITY_LABELS,
  ALERT_TYPES,
  ALERT_TYPE_LABELS,
  localDateEndToIso,
  localDateStartToIso,
} from '@/modules/shared/constants/alerts';
import { useAlerts } from '@/modules/shared/queries/alertQueries';
import { useDevices } from '@/modules/shared/queries/deviceQueries';
import { useAllPlaces } from '@/modules/shared/queries/placeQueries';
import { getAlertErrorMessage } from '@/modules/shared/services/alertService';
import { useAllOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import type { Alert, AlertSeverity, AlertType } from '@/modules/shared/types';
import { ROUTES } from '@/config/routes';

export type AlertsPanelMode = 'super-admin' | 'admin' | 'user';

interface AlertsPageProps {
  panelMode?: AlertsPanelMode;
  title?: string;
  fixedOrgId?: string;
}

const VALID_LIMITS = new Set([10, 20, 50]);

export function AlertsPage({ panelMode = 'user', title = 'Alerts', fixedOrgId }: AlertsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedAlertId, setSelectedAlertId] = useState('');

  const isSuperAdmin = panelMode === 'super-admin';
  const hasFixedOrg = Boolean(fixedOrgId);
  const canFilterOrgAndPlace = panelMode === 'super-admin' || panelMode === 'admin';

  const dashboardRoute =
    panelMode === 'super-admin'
      ? ROUTES.SUPER_ADMIN.DASHBOARD
      : panelMode === 'admin'
      ? ROUTES.ADMIN.DASHBOARD
      : ROUTES.USER.DASHBOARD;

  const rawSeverity = searchParams.get('severity') ?? 'ALL';
  const severity =
    rawSeverity !== 'ALL' && ALERT_SEVERITIES.includes(rawSeverity as AlertSeverity)
      ? (rawSeverity as AlertSeverity)
      : 'ALL';

  const rawType = searchParams.get('type') ?? 'ALL';
  const type =
    rawType !== 'ALL' && ALERT_TYPES.includes(rawType as AlertType)
      ? (rawType as AlertType)
      : 'ALL';

  const orgId = hasFixedOrg
    ? (fixedOrgId ?? 'ALL')
    : canFilterOrgAndPlace
    ? (searchParams.get('orgId') ?? 'ALL')
    : 'ALL';
  const placeId = canFilterOrgAndPlace ? (searchParams.get('placeId') ?? 'ALL') : 'ALL';
  const deviceId = searchParams.get('deviceId') ?? 'ALL';
  const fromDate = searchParams.get('from') ?? '';
  const toDate = searchParams.get('to') ?? '';

  const rawPage = Number(searchParams.get('page') ?? '1');
  const page = Number.isInteger(rawPage) && rawPage >= 1 ? rawPage : 1;

  const rawLimit = Number(searchParams.get('limit') ?? '20');
  const limit = VALID_LIMITS.has(rawLimit) ? rawLimit : 20;

  const invalidDateRange = Boolean(fromDate && toDate && fromDate > toDate);

  const updateParams = (updates: Record<string, string | null>, resetPage = true) => {
    const next = new URLSearchParams(searchParams);
    for (const [k, v] of Object.entries(updates)) {
      if (!v || v === 'ALL') next.delete(k);
      else next.set(k, v);
    }
    if (resetPage) next.set('page', '1');
    setSearchParams(next, { replace: true });
  };

  const resetFilters = () => {
    setSearchParams(new URLSearchParams(), { replace: true });
  };

  const { data: orgs = [] } = useAllOrganizations(
    { status: 'all' },
    canFilterOrgAndPlace && !hasFixedOrg
  );
  const { data: places = [], isSuccess: placesLoaded } = useAllPlaces(
    {
      orgId: canFilterOrgAndPlace && orgId !== 'ALL' ? orgId : undefined,
      status: 'all',
    },
    canFilterOrgAndPlace && (!hasFixedOrg || orgId !== 'ALL')
  );

  const isInvalidFixedOrgPlace =
    hasFixedOrg &&
    placesLoaded &&
    placeId !== 'ALL' &&
    places.every((p) => String(p.id) !== String(placeId));

  useEffect(() => {
    if (!isInvalidFixedOrgPlace) return;
    const next = new URLSearchParams(searchParams);
    next.delete('placeId');
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [isInvalidFixedOrgPlace, searchParams, setSearchParams]);

  const effectivePlaceId = isInvalidFixedOrgPlace ? 'ALL' : placeId;

  const { data: devicesData, isSuccess: devicesLoaded } = useDevices(
    {
      page: 1,
      limit: 100,
      status: isSuperAdmin ? 'all' : 'ASSIGNED',
      ...(canFilterOrgAndPlace && orgId !== 'ALL' ? { orgId } : {}),
      ...(canFilterOrgAndPlace && effectivePlaceId !== 'ALL' ? { placeId: effectivePlaceId } : {}),
    },
    !hasFixedOrg || orgId !== 'ALL'
  );
  const devices = devicesData?.items ?? [];

  const isInvalidFixedOrgDevice =
    hasFixedOrg &&
    devicesLoaded &&
    deviceId !== 'ALL' &&
    devices.every((d) => String(d.id) !== String(deviceId));

  useEffect(() => {
    if (!isInvalidFixedOrgDevice) return;
    const next = new URLSearchParams(searchParams);
    next.delete('deviceId');
    next.set('page', '1');
    setSearchParams(next, { replace: true });
  }, [isInvalidFixedOrgDevice, searchParams, setSearchParams]);

  const effectiveDeviceId = isInvalidFixedOrgDevice ? 'ALL' : deviceId;

  const fromIso = fromDate ? localDateStartToIso(fromDate) : undefined;
  const toIso = toDate ? localDateEndToIso(toDate) : undefined;

  const { data, isLoading, isError, error, refetch } = useAlerts(
    {
      page,
      limit,
      ...(canFilterOrgAndPlace && orgId !== 'ALL' ? { orgId } : {}),
      ...(canFilterOrgAndPlace && effectivePlaceId !== 'ALL' ? { placeId: effectivePlaceId } : {}),
      ...(effectiveDeviceId !== 'ALL' ? { deviceId: effectiveDeviceId } : {}),
      ...(severity !== 'ALL' ? { severity } : {}),
      ...(type !== 'ALL' ? { type } : {}),
      ...(fromIso ? { from: fromIso } : {}),
      ...(toIso ? { to: toIso } : {}),
    },
    !invalidDateRange
  );

  const columns: ColumnDef<Alert>[] = [
    {
      key: 'occurredAt',
      header: 'Occurred',
      render: (a) => (
        <span className="text-[15px] text-slate-700 whitespace-nowrap" title={a.occurredAt}>
          {format(new Date(a.occurredAt), 'dd MMM yyyy, HH:mm')}
        </span>
      ),
    },
    {
      key: 'severity',
      header: 'Severity',
      render: (a) => <AlertSeverityBadge severity={a.severity} />,
    },
    {
      key: 'type',
      header: 'Type',
      render: (a) => <AlertTypeLabel type={a.type} />,
    },
    {
      key: 'title',
      header: 'Title',
      render: (a) => {
        const text = a.title || ALERT_TYPE_LABELS[a.type] || '—';
        return (
          <span
            className="block max-w-[200px] truncate text-[15px] font-medium text-slate-900"
            title={text}
          >
            {text}
          </span>
        );
      },
    },
    {
      key: 'place',
      header: 'Location',
      render: (a) => <AlertLocationCell name={a.place?.name} type={a.place?.type} />,
    },
    {
      key: 'device',
      header: 'Device',
      render: (a) => (
        <div className="min-w-0">
          <p className="font-mono text-[14px] font-medium text-slate-800">{a.device?.serialNo || '—'}</p>
          {a.device?.name && (
            <p className="truncate max-w-[160px] text-[13px] font-medium text-slate-600" title={a.device.name}>
              {a.device.name}
            </p>
          )}
        </div>
      ),
    },
    ...(canFilterOrgAndPlace
      ? [
          {
            key: 'org',
            header: 'Organization',
            render: (a: Alert) => (
              <span
                className="block max-w-[150px] truncate text-[15px] text-slate-700"
                title={a.org?.name ?? undefined}
              >
                {a.org?.name || '—'}
              </span>
            ),
          },
        ]
      : []),
    {
      key: 'media',
      header: 'Media',
      render: (a) => (
        <div className="flex items-center gap-1.5">
          <span
            title={a.hasImage ? 'Image available' : 'No image'}
            className={a.hasImage ? 'text-[#123B32]' : 'text-slate-300'}
          >
            <ImageIcon className="h-4 w-4" />
          </span>
          <span
            title={a.hasVideo ? 'Video available' : 'No video'}
            className={a.hasVideo ? 'text-[#123B32]' : 'text-slate-300'}
          >
            <VideoIcon className="h-4 w-4" />
          </span>
        </div>
      ),
    },
  ];

  const hasActiveFilters =
    severity !== 'ALL' ||
    type !== 'ALL' ||
    (!hasFixedOrg && orgId !== 'ALL') ||
    placeId !== 'ALL' ||
    deviceId !== 'ALL' ||
    Boolean(fromDate) ||
    Boolean(toDate);

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        breadcrumbs={[{ label: 'Dashboard', to: dashboardRoute }, { label: 'Alerts' }]}
      />

      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6">
          <FilterDropdown
            value={severity}
            onChange={(v) => updateParams({ severity: v })}
            allLabel="All Severities"
            options={ALERT_SEVERITIES.map((s) => ({ label: ALERT_SEVERITY_LABELS[s], value: s }))}
          />
          <FilterDropdown
            value={type}
            onChange={(v) => updateParams({ type: v })}
            allLabel="All Types"
            options={ALERT_TYPES.map((t) => ({ label: ALERT_TYPE_LABELS[t], value: t }))}
          />
          {canFilterOrgAndPlace && (
            <>
              {!hasFixedOrg && (
                <FilterDropdown
                  value={orgId}
                  onChange={(v) => updateParams({ orgId: v, placeId: 'ALL', deviceId: 'ALL' })}
                  allLabel="All Organizations"
                  options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                />
              )}
              <FilterDropdown
                value={placeId}
                onChange={(v) => updateParams({ placeId: v, deviceId: 'ALL' })}
                allLabel="All Locations"
                options={places.map((p) => ({ label: p.name, value: p.id }))}
              />
            </>
          )}
          <FilterDropdown
            value={deviceId}
            onChange={(v) => updateParams({ deviceId: v })}
            allLabel="All Devices"
            options={devices.map((d) => ({
              label: d.name ? `${d.serialNo} · ${d.name}` : d.serialNo,
              value: d.id,
            }))}
          />
          <Input
            type="date"
            aria-label="From date"
            value={fromDate}
            onChange={(e) => updateParams({ from: e.target.value || null })}
          />
          <Input
            type="date"
            aria-label="To date"
            value={toDate}
            onChange={(e) => updateParams({ to: e.target.value || null })}
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-500">Rows per page:</span>
            <FilterDropdown
              value={String(limit)}
              onChange={(v) => updateParams({ limit: v === 'ALL' ? '20' : v })}
              allLabel="20"
              options={[
                { label: '10', value: '10' },
                { label: '20', value: '20' },
                { label: '50', value: '50' },
              ]}
              className="w-24"
            />
          </div>
          {hasActiveFilters && (
            <Button type="button" variant="outline" size="sm" onClick={resetFilters}>
              <RotateCcw className="h-3.5 w-3.5" />
              Reset Filters
            </Button>
          )}
        </div>

        <div className="collapse-panel" data-open={invalidDateRange}>
          <div className="collapse-panel-inner">
            {invalidDateRange && (
              <p className="text-xs text-red-600">
                From date must be earlier than or equal to To date.
              </p>
            )}
          </div>
        </div>
      </div>

      <DataTable
        data={invalidDateRange ? [] : (data?.items ?? [])}
        columns={columns}
        keyExtractor={(a) => a.id}
        isLoading={isLoading && !invalidDateRange}
        isError={isError && !invalidDateRange}
        errorMessage={getAlertErrorMessage(error, 'Unable to load alerts.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? limit}
        total={invalidDateRange ? 0 : (data?.total ?? 0)}
        totalPages={invalidDateRange ? 1 : Math.max(1, data?.totalPages ?? 1)}
        onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
        emptyTitle="No alerts found"
        onRowClick={(a) => setSelectedAlertId(a.id)}
      />

      <AlertDetailDialog
        alertId={selectedAlertId}
        isSuperAdmin={isSuperAdmin}
        canDownload={panelMode === 'super-admin' || panelMode === 'admin'}
        onClose={() => setSelectedAlertId('')}
      />
    </div>
  );
}
