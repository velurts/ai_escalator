// Awaits backend detection events module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

export function CameraEventsPage() {
  return (
    <div className="space-y-6">
      <PageHeader title="Camera Events" />
      <ComingSoon title="Camera Events" />
    </div>
  );
}
