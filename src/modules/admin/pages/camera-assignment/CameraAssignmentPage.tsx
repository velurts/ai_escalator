import { useState } from 'react';
import { GitBranch } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/modules/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useCameras, useUpdateCamera } from '@/modules/shared/queries/cameraQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { Camera } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';

export function CameraAssignmentPage() {
  const user = useAppSelector((s) => s.auth.user);
  const orgId = user?.organizationId ?? '';

  const { data: camerasData, isLoading } = useCameras({ organizationId: orgId, pageSize: 100 });
  const { data: sitesData } = useSites({ organizationId: orgId, pageSize: 100 });
  const updateCamera = useUpdateCamera();

  const cameras = camerasData?.items ?? [];
  const sites = sitesData?.items ?? [];

  const [filterTab, setFilterTab] = useState<'all' | 'assigned' | 'unassigned'>('all');
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const [siteId, setSiteId] = useState('');
  const [location, setLocation] = useState('');
  const [confirmAssignOpen, setConfirmAssignOpen] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const activeCam = cameras.find((c) => c.id === selectedCameraId) ?? cameras[0];
  const compatibleSites = activeCam
    ? sites.filter((s) =>
        activeCam.equipmentType ? s.equipmentTypes.includes(activeCam.equipmentType) : true
      )
    : sites;

  const effectiveSiteId = siteId || activeCam?.siteId || compatibleSites[0]?.id || '';
  const effectiveLocation = location || activeCam?.location || '';

  const handleRequestAssign = () => {
    if (!activeCam) return;
    if (!effectiveSiteId) {
      toast.error('No compatible site is available for this camera equipment type.');
      return;
    }
    const targetSite = sites.find((s) => s.id === effectiveSiteId);
    if (
      targetSite &&
      activeCam.equipmentType &&
      !targetSite.equipmentTypes.includes(activeCam.equipmentType)
    ) {
      toast.error(
        `Cannot assign ${activeCam.equipmentType} camera to a site configured only for ${targetSite.equipmentTypes.join(', ')}.`
      );
      return;
    }
    setConfirmAssignOpen(true);
  };

  const handleAssign = async () => {
    if (!activeCam || !effectiveSiteId) return;
    const targetSite = sites.find((s) => s.id === effectiveSiteId);
    try {
      await updateCamera.mutateAsync({
        id: activeCam.id,
        payload: {
          siteId: effectiveSiteId,
          location: effectiveLocation,
        },
      });
      setConfirmAssignOpen(false);
      setSiteId('');
      setLocation('');
      setSuccessInfo({
        title: 'Camera Assigned',
        message: `"${activeCam.name}" has been assigned to ${targetSite?.name ?? 'the selected site'}.`,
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
      header: 'Assigned Site',
      render: (c) =>
        c.siteId ? (
          <div>
            <p className="text-xs font-medium text-slate-800">{c.siteName}</p>
            <p className="text-xs text-slate-500 truncate max-w-[200px]">{c.location}</p>
          </div>
        ) : (
          <span className="inline-flex rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-medium text-amber-700 border border-amber-200">
            Unassigned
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
          onClick={() => {
            setSelectedCameraId(c.id);
            setSiteId('');
            setLocation('');
          }}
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
        description="Assign your organization's cameras to compatible Lift or Escalator sites."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Camera Assignment' },
        ]}
      />

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Assign / Reassign Camera to Site</CardTitle>
          {activeCam && <EquipmentBadge equipmentType={activeCam.equipmentType} />}
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label>Organization Camera</Label>
              <Select
                value={activeCam?.id ?? ''}
                onChange={(e) => {
                  setSelectedCameraId(e.target.value);
                  setSiteId('');
                  setLocation('');
                }}
                options={cameras.map((c) => ({
                  label: `${c.name} (${c.siteId ? c.siteName : 'Unassigned'})`,
                  value: c.id,
                }))}
              />
            </div>

            <div className="space-y-1.5">
              <Label>Compatible Site</Label>
              <Select
                value={effectiveSiteId}
                onChange={(e) => setSiteId(e.target.value)}
                options={
                  compatibleSites.length
                    ? compatibleSites.map((s) => ({
                        label: `${s.name} (${s.equipmentTypes.join(' & ')})`,
                        value: s.id,
                      }))
                    : [{ label: 'No compatible site found', value: '' }]
                }
              />
            </div>

            <div className="space-y-1.5">
              <Label>Monitoring Location</Label>
              <Input
                value={effectiveLocation}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="e.g. Level 1 Atrium Escalator"
              />
            </div>
          </div>

          <Button
            onClick={handleRequestAssign}
            disabled={updateCamera.isPending || !activeCam || !compatibleSites.length}
          >
            {updateCamera.isPending ? 'Saving...' : 'Save Site Assignment'}
          </Button>
        </CardContent>
      </Card>

      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-slate-900">Organization Cameras</h2>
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

      <ConfirmDialog
        open={confirmAssignOpen}
        onOpenChange={setConfirmAssignOpen}
        title="Confirm Site Assignment"
        description={`Are you sure you want to assign "${activeCam?.name}" to "${
          sites.find((s) => s.id === effectiveSiteId)?.name ?? 'this site'
        }"?`}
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
