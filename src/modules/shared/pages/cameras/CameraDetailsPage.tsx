import { ArrowLeft, Bell, Images } from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { DeviceCommandsSection } from '@/modules/shared/components/devices/DeviceCommandsSection';
import { DeviceStatusResult } from '@/modules/shared/components/devices/DeviceStatusResult';
import { LiveStreamCard } from '@/modules/shared/components/devices/LiveStreamCard';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useDevice } from '@/modules/shared/queries/deviceQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { formatDateTime } from '@/modules/shared/utils/formatters';
import { useAppSelector } from '@/redux/hooks';

export function CameraDetailsPage({ isAdmin: _isAdmin = true }: { isAdmin?: boolean }) {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();
  const selectedOrgId = useAppSelector((s) => s.auth.selectedOrgId);
  const fromReturnedDevices =
    isSuperAdmin &&
    (location.state as { from?: string } | null)?.from === 'returned-devices';

  const dashboardRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.DASHBOARD
    : isOrgAdmin
    ? ROUTES.ADMIN.DASHBOARD
    : ROUTES.USER.DASHBOARD;
  const alertsRoute = isSuperAdmin
    ? ROUTES.SUPER_ADMIN.ALERTS
    : isOrgAdmin
    ? ROUTES.ADMIN.ALERTS
    : ROUTES.USER.ALERTS;
  const camerasRoute = isSuperAdmin
    ? fromReturnedDevices
      ? ROUTES.SUPER_ADMIN.RETURNED_DEVICES
      : ROUTES.SUPER_ADMIN.CAMERAS
    : isOrgAdmin
    ? ROUTES.ADMIN.CAMERAS
    : ROUTES.USER.CAMERAS;

  const {
    data: device,
    isLoading: deviceLoading,
    isError: deviceError,
    error: deviceErrorObj,
    refetch: refetchDevice,
  } = useDevice(id, Boolean(id));

  if (deviceLoading) return <LoadingSkeleton rows={6} />;
  if (deviceError || !device) {
    const normalized = normalizeApiError(deviceErrorObj, 'Unable to load device details.');
    if (normalized.status === 404 || normalized.status === 403) {
      return (
        <div className="space-y-4">
          <ErrorState
            title="Device not found"
            message="This device does not exist or is not assigned to your account."
          />
          <div className="flex justify-center">
            <Button variant="outline" onClick={() => navigate(camerasRoute)}>
              <ArrowLeft className="h-4 w-4" />
              Back to Devices
            </Button>
          </div>
        </div>
      );
    }
    return (
      <ErrorState
        message={getDeviceErrorMessage(deviceErrorObj, 'Unable to load device details.')}
        onRetry={() => void refetchDevice()}
      />
    );
  }

  if (
    isOrgAdmin &&
    (!selectedOrgId || String(device.currentAssignment?.org.id ?? '') !== String(selectedOrgId))
  ) {
    return (
      <div className="space-y-4">
        <ErrorState
          title="Device not available"
          message="This device is not assigned to your selected organization."
        />
        <div className="flex justify-center">
          <Button variant="outline" onClick={() => navigate(camerasRoute)}>
            <ArrowLeft className="h-4 w-4" />
            Back to Devices
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={device.name || device.serialNo}
        description={
          device.currentAssignment
            ? `${device.currentAssignment.org.name} • ${device.currentAssignment.place.name} (${device.currentAssignment.place.type})`
            : `Serial: ${device.serialNo} • Unassigned`
        }
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
          { label: fromReturnedDevices ? 'Returned Devices' : 'Devices', to: camerasRoute },
          { label: device.serialNo },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              onClick={() => navigate(`${alertsRoute}?deviceId=${device.id}`)}
            >
              <Bell className="h-4 w-4" />
              View alerts
            </Button>
            {(isSuperAdmin || isOrgAdmin) && (
              <Button
                variant="outline"
                onClick={() =>
                  navigate(
                    `${isSuperAdmin ? ROUTES.SUPER_ADMIN.MEDIA : ROUTES.ADMIN.MEDIA}?deviceId=${device.id}`
                  )
                }
              >
                <Images className="h-4 w-4" />
                View media
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate(camerasRoute)}>
              <ArrowLeft className="h-4 w-4" />
              {fromReturnedDevices ? 'Back to Returned Devices' : 'Back to Devices'}
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Serial Number</p>
          <p className="mt-1 font-mono text-sm font-semibold text-slate-900">{device.serialNo}</p>
        </div>
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Status</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">{device.status}</p>
        </div>
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Microphone</p>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {device.hasMic ? 'Enabled' : 'Disabled'}
          </p>
        </div>
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Last Seen / Last Health</p>
          <p className="mt-1 text-xs font-semibold text-slate-900">
            Seen: {device.lastSeenAt ? formatDateTime(device.lastSeenAt) : 'Never'}
          </p>
          <p className="text-xs font-semibold text-slate-900">
            Health: {device.lastHealthAt ? formatDateTime(device.lastHealthAt) : 'Never'}
          </p>
        </div>
      </div>

      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-2">
        <h3 className="text-sm font-semibold text-slate-700">Current Assignment</h3>
        {device.currentAssignment ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 text-xs">
            <div>
              <p className="font-medium text-slate-500">Organization</p>
              <p className="font-semibold text-slate-900">{device.currentAssignment.org.name}</p>
            </div>
            <div>
              <p className="font-medium text-slate-500">Location</p>
              <p className="font-semibold text-slate-900">
                {device.currentAssignment.place.name} ({device.currentAssignment.place.type})
              </p>
            </div>
            <div>
              <p className="font-medium text-slate-500">Assigned At</p>
              <p className="font-semibold text-slate-900">
                {formatDateTime(device.currentAssignment.assignedAt)}
              </p>
            </div>
          </div>
        ) : (
          <p className="text-xs text-slate-500">This device is not currently assigned.</p>
        )}
      </div>

      <LiveStreamCard
        streamUrl={device.streamUrl}
        deviceLabel={device.name || device.serialNo}
      />

      {!isSuperAdmin && device.lastHealth && Object.keys(device.lastHealth).length > 0 && (
        <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
          <h3 className="text-sm font-semibold text-slate-700">Device Health</h3>
          <DeviceStatusResult result={device.lastHealth} />
        </div>
      )}

      {isSuperAdmin && (
        <>
          <DeviceCommandsSection device={device} />
          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-1.5">
            <h3 className="text-sm font-semibold text-slate-700">Latest Health Data</h3>
            {device.lastHealth ? (
              <pre className="max-h-40 overflow-auto rounded bg-slate-50 p-3 text-xs text-slate-800">
                {JSON.stringify(device.lastHealth, null, 2)}
              </pre>
            ) : (
              <p className="text-xs text-slate-500">No health data recorded yet.</p>
            )}
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-3">
            <h3 className="text-sm font-semibold text-slate-700">
              Assignment History ({device.assignments?.length ?? 0})
            </h3>
            {device.assignments && device.assignments.length > 0 ? (
              <div className="space-y-2">
                {device.assignments.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-col gap-1 rounded-[8px] border border-[#E2E8F0] p-3 sm:flex-row sm:items-center sm:justify-between text-xs"
                  >
                    <div>
                      <p className="font-semibold text-slate-900">
                        {a.place.name} ({a.place.type}) · {a.org.name}
                      </p>
                      <p className="text-slate-500">
                        Assigned: {formatDateTime(a.assignedAt)}
                        {a.returnedAt
                          ? ` • Returned: ${formatDateTime(a.returnedAt)}`
                          : ' • Active'}
                      </p>
                      {a.returnReason && (
                        <p className="text-slate-600">Reason: {a.returnReason}</p>
                      )}
                    </div>
                    <StatusBadge status={a.returnedAt ? 'Inactive' : 'Active'} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-500">No assignment history recorded.</p>
            )}
          </div>
        </>
      )}
    </div>
  );
}
