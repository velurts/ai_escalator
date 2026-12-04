import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useCameraStatus } from '@/modules/shared/queries/cameraQueries';
import type { CameraStatus, EquipmentTypeFilter } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDuration, formatRelativeTime } from '@/modules/shared/utils/formatters';

export function CameraStatusPage({
  isAdmin: _isAdmin = true,
  embedded = false,
}: {
  isAdmin?: boolean;
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const { user, isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();
  const [equipmentFilter, setEquipmentFilter] = useState<EquipmentTypeFilter>('ALL');
  const [operationFilter, setOperationFilter] = useState('ALL');

  const { data, isLoading, isError, error, refetch, isFetching } = useCameraStatus({
    equipmentType: equipmentFilter,
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
  });

  const rows = (data ?? []).filter(
    (r) => operationFilter === 'ALL' || r.operationalState === operationFilter
  );

  const columns: ColumnDef<CameraStatus>[] = [
    {
      key: 'cameraName',
      header: 'Camera',
      render: (r) => (
        <div>
          <p className="font-semibold text-slate-900">{r.cameraName}</p>
          <p className="text-xs text-slate-500">{r.siteName}</p>
        </div>
      ),
    },
    {
      key: 'equipmentType',
      header: 'Equipment',
      render: (r) => <EquipmentBadge equipmentType={r.equipmentType} />,
    },
    {
      key: 'operationalState',
      header: 'Operation',
      render: (r) => <StatusBadge status={r.operationalState ?? 'Idle'} />,
    },
    {
      key: 'usageTimeMinutes',
      header: 'Usage Time',
      render: (r) => (
        <span className="text-xs font-medium text-emerald-700">
          {formatDuration((r.usageTimeMinutes ?? 0) * 60)}
        </span>
      ),
    },
    {
      key: 'noUsageTimeMinutes',
      header: 'Idle Time',
      render: (r) => (
        <span className="text-xs font-medium text-slate-600">
          {formatDuration((r.noUsageTimeMinutes ?? 0) * 60)}
        </span>
      ),
    },
    {
      key: 'connectionStatus',
      header: 'Connection',
      render: (r) => <StatusBadge status={r.connectionStatus} />,
    },
    {
      key: 'aiProcessingStatus',
      header: 'AI Processing',
      render: (r) => <StatusBadge status={r.aiProcessingStatus} />,
    },
    {
      key: 'lastHeartbeat',
      header: 'Last Heartbeat',
      render: (r) => <span className="text-xs text-slate-500">{formatRelativeTime(r.lastHeartbeat)}</span>,
    },
  ];

  const filterBar = (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <FilterDropdown
          value={equipmentFilter}
          onChange={(v) => setEquipmentFilter(v as EquipmentTypeFilter)}
          allLabel="All Equipment"
          options={[
            { label: 'Lift', value: 'LIFT' },
            { label: 'Escalator', value: 'ESCALATOR' },
          ]}
          className="w-40"
        />
        <FilterDropdown
          value={operationFilter}
          onChange={setOperationFilter}
          allLabel="All Operations"
          options={[
            { label: 'Running', value: 'Running' },
            { label: 'Idle', value: 'Idle' },
          ]}
          className="w-40"
        />
      </div>
      {embedded && (
        <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
          <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
          Refresh Status
        </Button>
      )}
    </div>
  );

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          title="Camera Status"
          description="R&D equipment running/idle state, usage time, idle time, and camera stream health."
          breadcrumbs={[
            {
              label: 'Dashboard',
              to: isSuperAdmin
                ? ROUTES.SUPER_ADMIN.DASHBOARD
                : isOrgAdmin
                ? ROUTES.ADMIN.DASHBOARD
                : ROUTES.USER.DASHBOARD,
            },
            { label: 'Camera Status' },
          ]}
          actions={
            <Button variant="outline" size="sm" onClick={() => void refetch()} disabled={isFetching}>
              <RefreshCw className={`h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
              Refresh
            </Button>
          }
        />
      )}

      {filterBar}

      <DataTable
        data={rows}
        columns={columns}
        keyExtractor={(r) => r.cameraId}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load camera status.')}
        onRetry={() => void refetch()}
        onRowClick={(r) =>
          navigate(
            isSuperAdmin
              ? ROUTES.SUPER_ADMIN.CAMERA_DETAILS(r.cameraId)
              : isOrgAdmin
              ? ROUTES.ADMIN.CAMERA_DETAILS(r.cameraId)
              : ROUTES.USER.CAMERA_DETAILS(r.cameraId)
          )
        }
      />
    </div>
  );
}
