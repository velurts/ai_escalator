import { ComingSoon } from '@/modules/shared/components/common/ComingSoon';
import { DeviceManagementView } from '@/modules/super-admin/pages/devices/DeviceManagementView';

export type CameraPanelMode = 'super-admin' | 'admin' | 'user';

export function CamerasPage({
  panelMode = 'admin',
  defaultOpenAdd = false,
  embedded = false,
}: {
  panelMode?: CameraPanelMode;
  defaultOpenAdd?: boolean;
  embedded?: boolean;
}) {
  if (panelMode === 'super-admin' || panelMode === 'admin') {
    return (
      <DeviceManagementView
        isSuperAdmin={panelMode === 'super-admin'}
        defaultOpenAdd={defaultOpenAdd}
        embedded={embedded}
      />
    );
  }

  // User camera list awaits user cameras and stream backend module.
  return <ComingSoon title="Camera View" />;
}
