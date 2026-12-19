import { DeviceManagementView } from '@/modules/super-admin/pages/devices/DeviceManagementView';

export type CameraPanelMode = 'super-admin' | 'admin' | 'user';

export function CamerasPage({
  panelMode = 'admin',
  defaultOpenAdd = false,
  embedded = false,
  fixedOrgId,
}: {
  panelMode?: CameraPanelMode;
  defaultOpenAdd?: boolean;
  embedded?: boolean;
  fixedOrgId?: string;
}) {
  return (
    <DeviceManagementView
      isSuperAdmin={panelMode === 'super-admin'}
      isUserMode={panelMode === 'user'}
      defaultOpenAdd={defaultOpenAdd}
      embedded={embedded}
      fixedOrgId={fixedOrgId}
    />
  );
}
