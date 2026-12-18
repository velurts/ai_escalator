// Awaits backend live camera status & telemetry module.
import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';

export function CameraStatusPage({
  isAdmin: _isAdmin = true,
  embedded = false,
}: {
  isAdmin?: boolean;
  embedded?: boolean;
}) {
  if (embedded) {
    return <ComingSoon title="Camera Status" />;
  }

  return (
    <div className="space-y-6">
      <PageHeader title="Camera Status" />
      <ComingSoon title="Camera Status" />
    </div>
  );
}
