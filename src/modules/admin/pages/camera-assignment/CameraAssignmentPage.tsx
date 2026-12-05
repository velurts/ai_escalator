import { useState } from 'react';
import { GitBranch } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { LocationPickerInput } from '@/modules/shared/components/common/LocationPickerInput';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useCameras, useUpdateCamera } from '@/modules/shared/queries/cameraQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import type { Camera } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

export function CameraAssignmentPage() {
  const { isSuperAdmin } = useAuth();

  const { data: camerasData, isLoading } = useCameras({ pageSize: 100 });
  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({ pageSize: 200 });
  const updateCamera = useUpdateCamera();

  const cameras = camerasData?.items ?? [];
  const orgs = orgsData?.items ?? [];
  const sites = sitesData?.items ?? [];

  const [filterTab, setFilterTab] = useState<'all' | 'assigned' | 'unassigned'>('all');
  const [assigningCam, setAssigningCam] = useState<Camera | null>(null);
  const [selectedOrgId, setSelectedOrgId] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [location, setLocation] = useState('');
  const [confirmAssignOpen, setConfirmAssignOpen] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const openAssignModal = (cam: Camera) => {
    const initialOrgId = cam.organizationId || orgs[0]?.id || '';
    const compatibleForOrg = sites.filter(
      (s) =>
        s.organizationId === initialOrgId &&
        (cam.equipmentType ? s.equipmentTypes.includes(cam.equipmentType) : true)
    );
    const initialSiteId =
      cam.siteId && compatibleForOrg.some((s) => s.id === cam.siteId)
        ? cam.siteId
        : compatibleForOrg[0]?.id ?? '';

    setAssigningCam(cam);
    setSelectedOrgId(initialOrgId);
    setSelectedSiteId(initialSiteId);
    setLocation(cam.location ?? '');
  };

  const compatibleSites = assigningCam
    ? sites.filter((s) => {
        const matchesOrg = !selectedOrgId || s.organizationId === selectedOrgId;
        const matchesEq = assigningCam.equipmentType
          ? s.equipmentTypes.includes(assigningCam.equipmentType)
          : true;
        return matchesOrg && matchesEq;
      })
    : [];

  const handleOrgChange = (nextOrgId: string) => {
    setSelectedOrgId(nextOrgId);
    if (!assigningCam) {
      setSelectedSiteId('');
      return;
    }
    const nextCompatible = sites.filter(
      (s) =>
        s.organizationId === nextOrgId &&
        (assigningCam.equipmentType ? s.equipmentTypes.includes(assigningCam.equipmentType) : true)
    );
    setSelectedSiteId(nextCompatible[0]?.id ?? '');
  };

  const handleRequestAssign = () => {
    if (!assigningCam) return;
    if (!selectedOrgId) {
      toast.error('Please select an organization.');
      return;
    }
    if (!selectedSiteId) {
      toast.error('No compatible site is available for this organization and equipment type.');
      return;
    }
    const targetSite = sites.find((s) => s.id === selectedSiteId);
    if (
      targetSite &&
      assigningCam.equipmentType &&
      !targetSite.equipmentTypes.includes(assigningCam.equipmentType)
    ) {
      toast.error(
        `Cannot assign ${assigningCam.equipmentType} camera to a site configured only for ${targetSite.equipmentTypes.join(', ')}.`
      );
      return;
    }
    setConfirmAssignOpen(true);
  };

  const handleAssign = async () => {
    if (!assigningCam || !selectedSiteId) return;
    const targetSite = sites.find((s) => s.id === selectedSiteId);
    const targetOrg = orgs.find((o) => o.id === (targetSite?.organizationId ?? selectedOrgId));
    try {
      await updateCamera.mutateAsync({
        id: assigningCam.id,
        payload: {
          organizationId: targetSite?.organizationId ?? selectedOrgId,
          siteId: selectedSiteId,
          location: location.trim() || assigningCam.location,
        },
      });
      const camName = assigningCam.name;
      setConfirmAssignOpen(false);
      setAssigningCam(null);
      setSuccessInfo({
        title: 'Camera Assigned',
        message: `"${camName}" has been assigned to ${targetOrg?.name ?? 'organization'} • ${targetSite?.name ?? 'selected site'}.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update camera assignment.'));
    }
  };

  const filteredCameras = cameras.filter((c) => {
    if (filterTab === 'assigned') return Boolean(c.siteId);
    if (filterTab === 'unassigned') return !c.siteId;
    return true;
  });

  const columns: ColumnDef<Camera>[] = [
    {
      key: 'name',
      header: 'Camera',
      render: (c) => (
        <div>
          <p className="font-semibold text-slate-900">{c.name}</p>
          <p className="text-xs text-slate-500">{c.referenceId}</p>
        </div>
      ),
    },
    {
      key: 'equipmentType',
      header: 'Equipment',
      render: (c) => <EquipmentBadge equipmentType={c.equipmentType} />,
    },
    {
      key: 'siteName',
      header: 'Organization & Site',
      render: (c) =>
        c.siteId ? (
          <div>
            <p className="text-xs font-medium text-slate-800">
              {c.organizationName} • {c.siteName}
            </p>
            <p className="text-xs text-slate-500 truncate max-w-[220px]">{c.location}</p>
          </div>
        ) : (
          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 border border-amber-200">
            {c.organizationId ? `${c.organizationName} • Unassigned` : 'Unassigned'}
          </span>
        ),
    },
    {
      key: 'connectionStatus',
      header: 'Status',
      render: (c) => <StatusBadge status={c.connectionStatus} />,
    },
    {
      key: 'actions',
      header: 'Action',
      render: (c) => (
        <Button
          size="sm"
          variant="outline"
          className="h-7 text-xs"
          onClick={() => openAssignModal(c)}
        >
          <GitBranch className="h-3.5 w-3.5" />
          {c.siteId ? 'Reassign' : 'Assign'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Camera Assignment"
        description="Assign or reassign cameras to an organization and a compatible Lift or Escalator site."
        breadcrumbs={[
          { label: 'Dashboard', to: isSuperAdmin ? ROUTES.SUPER_ADMIN.DASHBOARD : ROUTES.ADMIN.DASHBOARD },
          { label: 'Camera Assignment' },
        ]}
      />

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900">Cameras</h2>
          <Tabs
            value={filterTab}
            onValueChange={(v) => setFilterTab(v as 'all' | 'assigned' | 'unassigned')}
          >
            <TabsList>
              <TabsTrigger value="all">All ({cameras.length})</TabsTrigger>
              <TabsTrigger value="assigned">
                Assigned ({cameras.filter((c) => Boolean(c.siteId)).length})
              </TabsTrigger>
              <TabsTrigger value="unassigned">
                Unassigned ({cameras.filter((c) => !c.siteId).length})
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <DataTable
          data={filteredCameras}
          columns={columns}
          keyExtractor={(c) => c.id}
          isLoading={isLoading}
          emptyTitle="No cameras match this filter"
        />
      </div>

      {/* Assign / Reassign Popup Modal */}
      <Dialog
        open={Boolean(assigningCam)}
        onOpenChange={(open) => !open && setAssigningCam(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader className="flex-row items-center justify-between space-y-0 pr-6">
            <DialogTitle>{assigningCam?.siteId ? 'Reassign Camera' : 'Assign Camera'}</DialogTitle>
            {assigningCam && <EquipmentBadge equipmentType={assigningCam.equipmentType} />}
          </DialogHeader>

          {assigningCam && (
            <div className="space-y-4">
              <div className="rounded-[8px] border border-[#E2E8F0] bg-slate-50 px-3 py-2.5">
                <p className="text-sm font-semibold text-slate-900">{assigningCam.name}</p>
                <p className="text-xs text-slate-500">{assigningCam.referenceId}</p>
              </div>

              <div className="space-y-1.5">
                <Label>Select Organization</Label>
                <Select
                  value={selectedOrgId}
                  onChange={(e) => handleOrgChange(e.target.value)}
                  options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Select Site</Label>
                <Select
                  value={selectedSiteId}
                  onChange={(e) => setSelectedSiteId(e.target.value)}
                  options={
                    compatibleSites.length
                      ? compatibleSites.map((s) => ({
                          label: `${s.name} (${s.equipmentTypes.join(' & ')})`,
                          value: s.id,
                        }))
                      : [{ label: 'No compatible site in this organization', value: '' }]
                  }
                />
              </div>

              <div className="space-y-1.5">
                <Label>Monitoring Location</Label>
                <LocationPickerInput
                  value={location}
                  onChange={setLocation}
                  placeholder="e.g. North Atrium Level 2"
                />
              </div>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAssigningCam(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleRequestAssign}
              disabled={updateCamera.isPending || !selectedSiteId}
            >
              {updateCamera.isPending ? 'Assigning...' : 'Assign Camera'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmAssignOpen}
        onOpenChange={setConfirmAssignOpen}
        title="Confirm Site Assignment"
        description={`Are you sure you want to assign "${assigningCam?.name}" to "${
          orgs.find((o) => o.id === selectedOrgId)?.name ?? 'organization'
        } • ${sites.find((s) => s.id === selectedSiteId)?.name ?? 'selected site'}"?`}
        confirmLabel="Confirm Assignment"
        variant="warning"
        isLoading={updateCamera.isPending}
        onConfirm={handleAssign}
      />

      <SuccessDialog
        open={Boolean(successInfo)}
        onOpenChange={(open) => !open && setSuccessInfo(null)}
        title={successInfo?.title}
        message={successInfo?.message ?? ''}
      />
    </div>
  );
}
