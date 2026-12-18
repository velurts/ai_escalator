import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera as CameraIcon, CheckCircle2, CircleDashed, Edit, Eye, Plus, Power, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import {
  useCameras,
  useCreateCamera,
  useDeleteCamera,
  useUpdateCamera,
} from '@/modules/shared/queries/cameraQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { Camera } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDuration, formatRelativeTime } from '@/modules/shared/utils/formatters';
import { CameraStatusPage } from './CameraStatusPage';
import { DeviceManagementView } from '@/modules/super-admin/pages/devices/DeviceManagementView';

const cameraSchema = z.object({
  name: z.string().min(2, 'Camera name is required'),
  referenceId: z.string().min(2, 'Reference ID is required'),
  organizationId: z.string(),
  location: z.string().min(2, 'Location is required'),
  cameraType: z.string().min(2, 'Camera type is required'),
  equipmentType: z.enum(['LIFT', 'ESCALATOR']),
  streamReference: z.string().min(4, 'Stream reference is required'),
  connectionStatus: z.enum(['Online', 'Offline', 'Connecting', 'Unknown']),
  aiProcessingStatus: z.enum(['Processing', 'Not Processing', 'Error', 'Unknown']),
  installationDate: z.string().min(4, 'Installation date is required'),
});

type CameraFormValues = z.infer<typeof cameraSchema>;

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

  return (
    <UserCamerasView
      panelMode={panelMode}
      defaultOpenAdd={defaultOpenAdd}
      embedded={embedded}
    />
  );
}

function UserCamerasView({
  panelMode = 'user',
  defaultOpenAdd = false,
  embedded = false,
}: {
  panelMode?: CameraPanelMode;
  defaultOpenAdd?: boolean;
  embedded?: boolean;
}) {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const isSuperAdmin = panelMode === 'super-admin';
  const isAdmin = panelMode === 'admin';

  const [activeTab, setActiveTab] = useState<'all' | 'status'>('all');
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState(isSuperAdmin ? 'ALL' : user?.organizationId ?? 'ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [formOpen, setFormOpen] = useState(defaultOpenAdd && isSuperAdmin);
  const [editingCam, setEditingCam] = useState<Camera | null>(null);
  const [pendingEditValues, setPendingEditValues] = useState<CameraFormValues | null>(null);
  const [togglingCam, setTogglingCam] = useState<Camera | null>(null);
  const [deletingCam, setDeletingCam] = useState<Camera | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
    pageSize: 100,
  });
  const orgs = orgsData?.items ?? [];
  const sites = (sitesData?.items ?? []).filter(
    (s) => isSuperAdmin || isAdmin || !user?.assignedSiteIds.length || user.assignedSiteIds.includes(s.id)
  );

  const { data: summaryData } = useCameras({
    pageSize: 1000,
    organizationId: isSuperAdmin ? undefined : user?.organizationId,
  });

  const allCamerasSummary = summaryData?.items ?? [];
  const totalCamerasCount = allCamerasSummary.length;
  const assignedCamerasCount = isSuperAdmin
    ? allCamerasSummary.filter((c) => Boolean(c.organizationId)).length
    : allCamerasSummary.filter((c) => Boolean(c.siteId)).length;
  const unassignedCamerasCount = totalCamerasCount - assignedCamerasCount;

  const { data, isLoading, isError, error, refetch } = useCameras({
    page,
    pageSize: 8,
    search,
    organizationId: isSuperAdmin ? orgFilter : user?.organizationId,
    siteId: siteFilter,
    equipmentType: equipmentFilter as 'ALL' | 'LIFT' | 'ESCALATOR',
    status: statusFilter,
    sortBy,
    sortOrder,
  });

  const createCamera = useCreateCamera();
  const updateCamera = useUpdateCamera();
  const deleteCamera = useDeleteCamera();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CameraFormValues>({
    resolver: zodResolver(cameraSchema),
    defaultValues: {
      name: '',
      referenceId: '',
      organizationId: '',
      location: '',
      cameraType: 'Fixed Dome 4K',
      equipmentType: 'LIFT',
      streamReference: 'stream://metroplex/live/new-cam',
      connectionStatus: 'Online',
      aiProcessingStatus: 'Processing',
      installationDate: '',
    },
  });

  const openCreateModal = () => {
    setEditingCam(null);
    reset({
      name: '',
      referenceId: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
      organizationId: '',
      location: 'Pending Site Assignment',
      cameraType: 'Fixed Dome 4K',
      equipmentType: 'LIFT',
      streamReference: 'stream://edge-relay/live/cam-new',
      connectionStatus: 'Online',
      aiProcessingStatus: 'Processing',
      installationDate: new Date().toISOString().slice(0, 10),
    });
    setFormOpen(true);
  };

  const openEditModal = (cam: Camera) => {
    setEditingCam(cam);
    reset({
      name: cam.name,
      referenceId: cam.referenceId,
      organizationId: cam.organizationId ?? '',
      location: cam.location,
      cameraType: cam.cameraType,
      equipmentType: cam.equipmentType ?? 'LIFT',
      streamReference: cam.streamReference,
      connectionStatus: cam.connectionStatus,
      aiProcessingStatus: cam.aiProcessingStatus,
      installationDate: cam.installationDate,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: CameraFormValues) => {
    if (editingCam) {
      setPendingEditValues(values);
      return;
    }
    try {
      await createCamera.mutateAsync({
        ...values,
        organizationId: values.organizationId || '',
        siteId: '',
        streamFormat: 'hls',
        lastConnectedTime: new Date().toISOString(),
        isActive: true,
      });
      setFormOpen(false);
      setSuccessInfo({
        title: 'Camera Registered',
        message: values.organizationId
          ? `"${values.name}" has been registered and assigned to the organization.`
          : `"${values.name}" has been registered as a general camera.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to save camera record.'));
    }
  };

  const confirmEdit = async () => {
    if (!editingCam || !pendingEditValues) return;
    try {
      const orgChanged = (editingCam.organizationId ?? '') !== (pendingEditValues.organizationId ?? '');
      await updateCamera.mutateAsync({
        id: editingCam.id,
        payload: {
          ...pendingEditValues,
          organizationId: pendingEditValues.organizationId || '',
          siteId: orgChanged ? '' : editingCam.siteId,
        },
      });
      setPendingEditValues(null);
      setFormOpen(false);
      setSuccessInfo({
        title: 'Camera Updated',
        message: `"${pendingEditValues.name}" has been updated successfully.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to save camera record.'));
    }
  };

  const confirmToggleActive = async () => {
    if (!togglingCam) return;
    const nextActive = !togglingCam.isActive;
    try {
      await updateCamera.mutateAsync({
        id: togglingCam.id,
        payload: {
          isActive: nextActive,
          connectionStatus: nextActive ? 'Online' : 'Offline',
        },
      });
      const camName = togglingCam.name;
      setTogglingCam(null);
      setSuccessInfo({
        title: 'Camera Status Updated',
        message: `"${camName}" has been ${nextActive ? 'activated' : 'deactivated'}.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update camera status.'));
    }
  };

  const handleSort = (key: string) => {
    if (sortBy === key) setSortOrder((p) => (p === 'asc' ? 'desc' : 'asc'));
    else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const getDetailsRoute = (camId: string) => {
    if (isSuperAdmin) return ROUTES.SUPER_ADMIN.CAMERA_DETAILS(camId);
    if (isAdmin) return ROUTES.ADMIN.CAMERA_DETAILS(camId);
    return ROUTES.USER.CAMERA_DETAILS(camId);
  };

  const getDashboardRoute = () => {
    if (isSuperAdmin) return ROUTES.SUPER_ADMIN.DASHBOARD;
    if (isAdmin) return ROUTES.ADMIN.DASHBOARD;
    return ROUTES.USER.DASHBOARD;
  };

  const visibleItems = (data?.items ?? []).filter(
    (c) =>
      isSuperAdmin ||
      isAdmin ||
      !user?.assignedSiteIds.length ||
      (c.siteId ? user.assignedSiteIds.includes(c.siteId) : false)
  );

  const columns: ColumnDef<Camera>[] = [
    {
      key: 'name',
      header: 'Camera',
      sortable: true,
      render: (c) => (
        <div className="flex items-center gap-2.5 min-w-[210px]">
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 whitespace-nowrap">{c.name}</p>
            <p className="text-xs text-slate-500 whitespace-nowrap">{c.referenceId}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'siteName',
      header: isSuperAdmin ? 'Organization & Site' : 'Site & Location',
      render: (c) => (
        <div className="min-w-[200px]">
          <p className="text-xs font-medium text-slate-800 whitespace-nowrap">
            {isSuperAdmin
              ? c.organizationId
                ? `${c.organizationName} • ${c.siteName}`
                : 'Unassigned (General)'
              : c.siteName}
          </p>
          <p className="text-xs text-slate-500 max-w-[220px] truncate">{c.location}</p>
        </div>
      ),
    },
    {
      key: 'equipmentType',
      header: 'Equipment',
      render: (c) => <EquipmentBadge equipmentType={c.equipmentType} />,
    },
    {
      key: 'operationalState',
      header: 'Operation',
      render: (c) => <StatusBadge status={c.operationalState ?? 'Idle'} />,
    },
    {
      key: 'equipmentUsageMinutes',
      header: 'Usage / Idle Time',
      render: (c) => (
        <div className="text-xs whitespace-nowrap">
          <p className="font-medium text-emerald-700">
            Run: {formatDuration((c.equipmentUsageMinutes ?? 0) * 60)}
          </p>
          <p className="text-slate-500">
            Idle: {formatDuration((c.equipmentIdleMinutes ?? 0) * 60)}
          </p>
        </div>
      ),
    },
    {
      key: 'connectionStatus',
      header: 'Connection',
      sortable: true,
      render: (c) => <StatusBadge status={c.connectionStatus} />,
    },
    {
      key: 'lastConnectedTime',
      header: 'Last Connected',
      sortable: true,
      render: (c) => <span className="text-xs text-slate-500 whitespace-nowrap">{formatRelativeTime(c.lastConnectedTime)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (c) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            title="View camera details"
            onClick={() => navigate(getDetailsRoute(c.id))}
          >
            <Eye className="h-4 w-4" />
          </Button>
          {isSuperAdmin && (
            <>
              <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditModal(c)}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title={c.isActive ? 'Deactivate' : 'Activate'}
                onClick={() => setTogglingCam(c)}
              >
                <Power className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Delete"
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                onClick={() => setDeletingCam(c)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const cameraListSection = (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search cameras by name, reference ID, or location..."
          className="w-full lg:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdmin && (
            <FilterDropdown
              value={orgFilter}
              onChange={(v) => {
                setOrgFilter(v);
                setSiteFilter('ALL');
                setPage(1);
              }}
              allLabel="All Organizations"
              options={[
                { label: 'Unassigned (General)', value: 'UNASSIGNED' },
                ...orgs.map((o) => ({ label: o.name, value: o.id })),
              ]}
              className="w-48"
            />
          )}
          {!isSuperAdmin && (
            <FilterDropdown
              value={siteFilter}
              onChange={(v) => {
                setSiteFilter(v);
                setPage(1);
              }}
              allLabel="All Sites"
              options={sites.map((s) => ({ label: s.name, value: s.id }))}
              className="w-44"
            />
          )}
          <FilterDropdown
            value={equipmentFilter}
            onChange={(v) => {
              setEquipmentFilter(v);
              setPage(1);
            }}
            allLabel="All Equipment"
            options={[
              { label: 'Lift', value: 'LIFT' },
              { label: 'Escalator', value: 'ESCALATOR' },
            ]}
            className="w-40"
          />
          <FilterDropdown
            value={statusFilter}
            onChange={(v) => {
              setStatusFilter(v);
              setPage(1);
            }}
            allLabel="All Statuses"
            options={[
              { label: 'Online', value: 'Online' },
              { label: 'Offline', value: 'Offline' },
              { label: 'Connecting', value: 'Connecting' },
              { label: 'Unknown', value: 'Unknown' },
            ]}
            className="w-36"
          />
        </div>
      </div>

      <DataTable
        data={visibleItems}
        columns={columns}
        keyExtractor={(c) => c.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load camera information.')}
        onRetry={() => void refetch()}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 8}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(c) => navigate(getDetailsRoute(c.id))}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          title="Camera Management"
          description={
            isSuperAdmin
              ? 'Register CCTV cameras generally or assign them directly to organizations.'
              : isAdmin
              ? 'View cameras assigned to your organization and monitor their operational status.'
              : 'View cameras assigned to your permitted sites.'
          }
          breadcrumbs={[
            { label: 'Dashboard', to: getDashboardRoute() },
            { label: 'Cameras' },
          ]}
          actions={
            isSuperAdmin && activeTab === 'all' ? (
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                Register Camera
              </Button>
            ) : undefined
          }
        />
      )}

      {(isSuperAdmin || isAdmin) && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <StatCard
            title="Total Cameras"
            value={totalCamerasCount}
            subtitle={isSuperAdmin ? 'All registered cameras' : 'Cameras in your organization'}
            icon={<CameraIcon className="h-5 w-5" />}
            accentColor="primary"
            onClick={() => {
              if (isSuperAdmin) setOrgFilter('ALL');
              else setSiteFilter('ALL');
              setPage(1);
            }}
          />
          <StatCard
            title="Assigned Cameras"
            value={assignedCamerasCount}
            subtitle={isSuperAdmin ? 'Assigned to an organization' : 'Allocated to a site'}
            icon={<CheckCircle2 className="h-5 w-5" />}
            accentColor="secondary"
          />
          <StatCard
            title="Unassigned Cameras"
            value={unassignedCamerasCount}
            subtitle={isSuperAdmin ? 'General cameras (no organization)' : 'Pending site assignment'}
            icon={<CircleDashed className="h-5 w-5" />}
            accentColor="warning"
            onClick={
              isSuperAdmin
                ? () => {
                    setOrgFilter('UNASSIGNED');
                    setPage(1);
                  }
                : undefined
            }
          />
        </div>
      )}

      {!embedded && (isSuperAdmin || isAdmin) ? (
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'all' | 'status')}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="all">All Cameras</TabsTrigger>
            <TabsTrigger value="status">Camera Status</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-0">
            {cameraListSection}
          </TabsContent>
          <TabsContent value="status" className="mt-0">
            <CameraStatusPage isAdmin={isSuperAdmin || isAdmin} embedded />
          </TabsContent>
        </Tabs>
      ) : (
        cameraListSection
      )}

      {isSuperAdmin && (
        <>
          <Dialog open={formOpen} onOpenChange={setFormOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>{editingCam ? 'Edit Camera' : 'Register Camera'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-3.5">
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Camera Name</Label>
                    <Input {...register('name')} />
                    {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Camera Reference ID</Label>
                    <Input {...register('referenceId')} />
                    {errors.referenceId && (
                      <p className="text-xs text-red-600">{errors.referenceId.message}</p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Assign to Organization (Optional)</Label>
                    <Select
                      options={[
                        { label: 'Unassigned (General Camera)', value: '' },
                        ...orgs.map((o) => ({ label: o.name, value: o.id })),
                      ]}
                      {...register('organizationId')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Equipment Type</Label>
                    <Select
                      options={[
                        { label: 'Lift', value: 'LIFT' },
                        { label: 'Escalator', value: 'ESCALATOR' },
                      ]}
                      {...register('equipmentType')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Location</Label>
                    <Input placeholder="Enter camera location" {...register('location')} />
                    {errors.location && <p className="text-xs text-red-600">{errors.location.message}</p>}
                  </div>
                  <div className="space-y-1.5">
                    <Label>Camera Type</Label>
                    <Input {...register('cameraType')} />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label>Stream Reference (supplied by R&amp;D / Backend)</Label>
                  <Input {...register('streamReference')} />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="space-y-1.5">
                    <Label>Connection Status</Label>
                    <Select
                      options={[
                        { label: 'Online', value: 'Online' },
                        { label: 'Offline', value: 'Offline' },
                        { label: 'Connecting', value: 'Connecting' },
                        { label: 'Unknown', value: 'Unknown' },
                      ]}
                      {...register('connectionStatus')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>AI Processing Status</Label>
                    <Select
                      options={[
                        { label: 'Processing', value: 'Processing' },
                        { label: 'Not Processing', value: 'Not Processing' },
                        { label: 'Error', value: 'Error' },
                        { label: 'Unknown', value: 'Unknown' },
                      ]}
                      {...register('aiProcessingStatus')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Installation Date</Label>
                    <Input type="date" {...register('installationDate')} />
                  </div>
                </div>

                <DialogFooter>
                  <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={createCamera.isPending || updateCamera.isPending}>
                    {editingCam ? 'Save Changes' : 'Register Camera'}
                  </Button>
                </DialogFooter>
              </form>
            </DialogContent>
          </Dialog>

          <ConfirmDialog
            open={Boolean(pendingEditValues)}
            onOpenChange={(open) => !open && setPendingEditValues(null)}
            title="Confirm Camera Update"
            description={`Are you sure you want to save changes to "${editingCam?.name}"?`}
            confirmLabel="Save Changes"
            variant="warning"
            isLoading={updateCamera.isPending}
            onConfirm={confirmEdit}
          />

          <ConfirmDialog
            open={Boolean(togglingCam)}
            onOpenChange={(open) => !open && setTogglingCam(null)}
            title="Confirm Camera Status Change"
            description={`Are you sure you want to ${
              togglingCam?.isActive ? 'deactivate' : 'activate'
            } "${togglingCam?.name}"?`}
            confirmLabel={togglingCam?.isActive ? 'Deactivate' : 'Activate'}
            variant="warning"
            isLoading={updateCamera.isPending}
            onConfirm={confirmToggleActive}
          />

          <ConfirmDialog
            open={Boolean(deletingCam)}
            onOpenChange={(open) => !open && setDeletingCam(null)}
            title="Delete Camera"
            description={`Are you sure you want to remove "${deletingCam?.name}"?`}
            confirmLabel="Delete"
            isLoading={deleteCamera.isPending}
            onConfirm={async () => {
              if (!deletingCam) return;
              const camName = deletingCam.name;
              await deleteCamera.mutateAsync(deletingCam.id);
              setDeletingCam(null);
              setSuccessInfo({
                title: 'Camera Deleted',
                message: `"${camName}" has been removed.`,
              });
            }}
          />

          <SuccessDialog
            open={Boolean(successInfo)}
            onOpenChange={(open) => !open && setSuccessInfo(null)}
            title={successInfo?.title}
            message={successInfo?.message ?? ''}
          />
        </>
      )}
    </div>
  );
}
