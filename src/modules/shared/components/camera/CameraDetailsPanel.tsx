import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { formatDate, formatDateTime, formatDuration } from '@/modules/shared/utils/formatters';
import type { Camera } from '@/modules/shared/types';

export function CameraDetailsPanel({ camera }: { camera: Camera }) {
  const rows = [
    { label: 'Camera ID', value: camera.id },
    { label: 'Reference ID', value: camera.referenceId },
    { label: 'Organization', value: camera.organizationName ?? camera.organizationId },
    { label: 'Site', value: camera.siteName ?? camera.siteId },
    { label: 'Location', value: camera.location },
    { label: 'Camera Type', value: camera.cameraType },
    { label: 'Equipment Operation', value: camera.operationalState ?? 'Idle' },
    {
      label: 'Equipment Usage Time',
      value: formatDuration((camera.equipmentUsageMinutes ?? 0) * 60),
    },
    {
      label: 'Equipment Idle Time',
      value: formatDuration((camera.equipmentIdleMinutes ?? 0) * 60),
    },
    { label: 'Stream Reference', value: camera.streamReference },
    { label: 'Last Connected', value: formatDateTime(camera.lastConnectedTime) },
    { label: 'Installed On', value: formatDate(camera.installationDate) },
  ];

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <CardTitle>{camera.name}</CardTitle>
          <div className="flex items-center gap-2">
            <StatusBadge status={camera.connectionStatus} />
            <StatusBadge status={camera.aiProcessingStatus} />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <p className="text-sm text-slate-600">{camera.description}</p>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map((item) => (
            <div key={item.label} className="rounded-[8px] border border-[#E2E8F0] bg-slate-50/60 p-3">
              <p className="text-[11px] font-medium uppercase tracking-wider text-slate-500">
                {item.label}
              </p>
              <p className="mt-1 truncate text-sm font-medium text-slate-900">{item.value}</p>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
