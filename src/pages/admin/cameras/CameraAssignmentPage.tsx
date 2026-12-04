import { PageHeader } from '@/components/common/PageHeader';
import { ROUTES } from '@/config/routes';

export function CameraAssignmentPage({
  embedded = false,
}: {
  embedded?: boolean;
  preselectedCameraId?: string;
}) {
  if (embedded) {
    return null;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Camera Assignment"
        description="Assign CCTV cameras to organizations, sites, and physical monitoring locations."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Cameras', to: ROUTES.ADMIN.CAMERAS },
          { label: 'Assignment' },
        ]}
      />
    </div>
  );
}
