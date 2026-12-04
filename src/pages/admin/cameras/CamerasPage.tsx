import { useEffect, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Camera as CameraIcon, Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Textarea } from '@/components/ui/textarea';
import { CameraAssignmentPage } from './CameraAssignmentPage';
import { CameraStatusPage } from './CameraStatusPage';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import {
  useCameras,
  useCreateCamera,
  useDeleteCamera,
  useUpdateCamera,
} from '@/queries/cameraQueries';
import { useOrganizations } from '@/queries/organizationQueries';
import { useSites } from '@/queries/siteQueries';
import type { Camera } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatRelativeTime } from '@/utils/formatters';

const cameraSchema = z.object({
  name: z.string().min(2, 'Camera name is required'),
  referenceId: z.string().min(2, 'Reference ID is required'),
  organizationId: z.string().min(1, 'Organization is required'),
  siteId: z.string().min(1, 'Site is required'),
  location: z.string().min(2, 'Location is required'),
  description: z.string().min(3, 'Description is required'),
  cameraType: z.string().min(2, 'Camera type is required'),
  streamReference: z.string().min(4, 'Stream reference is required'),
  connectionStatus: z.enum(['Online', 'Offline', 'Connecting', 'Unknown']),
  aiProcessingStatus: z.enum(['Processing', 'Not Processing', 'Error', 'Unknown']),
  installationDate: z.string().min(4, 'Installation date is required'),
});

type CameraFormValues = z.infer<typeof cameraSchema>;

export function CamerasPage({
  defaultOpenAdd = false,
  isAdmin = true,
}: {
  defaultOpenAdd?: boolean;
  isAdmin?: boolean;
}) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'all' | 'status'>('all');
  const [selectedAssignCameraId, setSelectedAssignCameraId] = useState<string>('');
  const assignmentSectionRef = useRef<HTMLDivElement>(null);
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingCam, setEditingCam] = useState<Camera | null>(null);
  const [deletingCam, setDeletingCam] = useState<Camera | null>(null);

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({ pageSize: 100 });
  const orgs = orgsData?.items ?? [];
  const sites = sitesData?.items ?? [];

  useEffect(() => {
    if (defaultOpenAdd && isAdmin) {
      setEditingCam(null);
      setFormOpen(true);
    }
  }, [defaultOpenAdd, isAdmin]);

  const { data, isLoading, isError, error, refetch } = useCameras({
    page,
    pageSize: 8,
    search,
    organizationId: orgFilter,
    siteId: siteFilter,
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
    watch,
    formState: { errors },
  } = useForm<CameraFormValues>({
    resolver: zodResolver(cameraSchema),
    defaultValues: {
      name: '',
      referenceId: '',
      organizationId: 'org-001',
      siteId: 'site-001',
      location: '',
      description: '',
      cameraType: 'Fixed Dome 4K',
      streamReference: 'stream://metroplex/site-001/new-cam',
      connectionStatus: 'Online',
      aiProcessingStatus: 'Processing',
      installationDate: new Date().toISOString().slice(0, 10),
    },
  });

  const selectedOrgId = watch('organizationId');
  const filteredSitesForForm = sites.filter((s) => s.organizationId === selectedOrgId);

  const openCreateModal = () => {
    setEditingCam(null);
    reset({
      name: '',
      referenceId: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
      organizationId: orgs[0]?.id ?? 'org-001',
      siteId: sites[0]?.id ?? 'site-001',
      location: '',
      description: '',
      cameraType: 'Fixed Dome 4K',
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
      organizationId: cam.organizationId,
      siteId: cam.siteId,
      location: cam.location,
      description: cam.description,
      cameraType: cam.cameraType,
      streamReference: cam.streamReference,
      connectionStatus: cam.connectionStatus,
      aiProcessingStatus: cam.aiProcessingStatus,
      installationDate: cam.installationDate,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: CameraFormValues) => {
    try {
      if (editingCam) {
        await updateCamera.mutateAsync({ id: editingCam.id, payload: values });
        toast.success('Camera updated successfully.');
      } else {
        const created = await createCamera.mutateAsync({
          ...values,
          streamFormat: 'hls',
          lastConnectedTime: new Date().toISOString(),
          isActive: true,
        });
        setSelectedAssignCameraId(created.id);
        toast.success('Camera registered successfully.');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to save camera record.'));
    }
  };

  const handleToggleActive = async (cam: Camera) => {
    try {
      await updateCamera.mutateAsync({
        id: cam.id,
        payload: {
          isActive: !cam.isActive,
          connectionStatus: !cam.isActive ? 'Online' : 'Offline',
        },
      });
      toast.success(cam.isActive ? 'Camera deactivated.' : 'Camera activated.');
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

  const columns: ColumnDef<Camera>[] = [
    {
      key: 'name',
      header: 'Camera',
      sortable: true,
      render: (c) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#123B32]/10 text-[#123B32]">
            <CameraIcon className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{c.name}</p>
            <p className="text-xs text-slate-500">{c.referenceId}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'siteName',
      header: 'Site & Location',
      render: (c) => (
        <div>
          <p className="text-xs font-medium text-slate-800">{c.siteName}</p>
          <p className="text-xs text-slate-500 max-w-[220px] truncate">{c.location}</p>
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
      key: 'aiProcessingStatus',
      header: 'AI Status',
      sortable: true,
      render: (c) => <StatusBadge status={c.aiProcessingStatus} />,
    },
    {
      key: 'lastConnectedTime',
      header: 'Last Connected',
      sortable: true,
      render: (c) => <span className="text-xs text-slate-500">{formatRelativeTime(c.lastConnectedTime)}</span>,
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
            onClick={() =>
              navigate(isAdmin ? ROUTES.ADMIN.CAMERA_DETAILS(c.id) : ROUTES.USER.CAMERA_DETAILS(c.id))
            }
          >
            <Eye className="h-4 w-4" />
          </Button>
          {isAdmin && (
            <>
              <Button
                variant="ghost"
                size="icon"
                title="Assign / Reassign Location"
                onClick={() => {
                  setSelectedAssignCameraId(c.id);
                  assignmentSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }}
              >
                <MapPin className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditModal(c)}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title={c.isActive ? 'Deactivate' : 'Activate'}
                onClick={() => handleToggleActive(c)}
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
          {isAdmin && (
            <FilterDropdown
              value={orgFilter}
              onChange={(v) => {
                setOrgFilter(v);
                setSiteFilter('ALL');
                setPage(1);
              }}
              allLabel="All Organizations"
              options={orgs.map((o) => ({ label: o.name, value: o.id }))}
              className="w-44"
            />
          )}
          <FilterDropdown
            value={siteFilter}
            onChange={(v) => {
              setSiteFilter(v);
              setPage(1);
            }}
            allLabel="All Sites"
            options={sites
              .filter((s) => orgFilter === 'ALL' || s.organizationId === orgFilter)
              .map((s) => ({ label: s.name, value: s.id }))}
            className="w-44"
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
        data={data?.items ?? []}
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
        onRowClick={(c) =>
          navigate(isAdmin ? ROUTES.ADMIN.CAMERA_DETAILS(c.id) : ROUTES.USER.CAMERA_DETAILS(c.id))
        }
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="Camera Management"
        description="Manage CCTV camera records, locations, stream references, and AI processing status."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: 'Cameras' },
        ]}
        actions={
          isAdmin && activeTab === 'all' ? (
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Camera
            </Button>
          ) : undefined
        }
      />

      {isAdmin ? (
        <Tabs
          value={activeTab}
          onValueChange={(v) => setActiveTab(v as 'all' | 'status')}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="all">All Cameras</TabsTrigger>
            <TabsTrigger value="status">Camera Status</TabsTrigger>
          </TabsList>

          <TabsContent value="all" className="mt-0 space-y-6">
            {cameraListSection}
            <div ref={assignmentSectionRef}>
              <CameraAssignmentPage
                embedded
                preselectedCameraId={selectedAssignCameraId}
              />
            </div>
          </TabsContent>
          <TabsContent value="status" className="mt-0">
            <CameraStatusPage isAdmin embedded />
          </TabsContent>
        </Tabs>
      ) : (
        cameraListSection
      )}

      {isAdmin && (
        <>
          <Dialog open={formOpen} onOpenChange={setFormOpen}>
            <DialogContent className="max-w-xl">
              <DialogHeader>
                <DialogTitle>{editingCam ? 'Edit Camera' : 'Add Camera'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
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
                    <Label>Organization</Label>
                    <Select
                      options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                      {...register('organizationId')}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label>Site</Label>
                    <Select
                      options={(filteredSitesForForm.length ? filteredSitesForForm : sites).map((s) => ({
                        label: s.name,
                        value: s.id,
                      }))}
                      {...register('siteId')}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Location (e.g., Atrium Escalator, Lift Lobby)</Label>
                    <Input {...register('location')} />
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

                <div className="space-y-1.5">
                  <Label>Description</Label>
                  <Textarea {...register('description')} rows={2} />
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
            open={Boolean(deletingCam)}
            onOpenChange={(open) => !open && setDeletingCam(null)}
            title="Delete Camera"
            description={`Are you sure you want to remove "${deletingCam?.name}"?`}
            confirmLabel="Delete"
            isLoading={deleteCamera.isPending}
            onConfirm={async () => {
              if (!deletingCam) return;
              await deleteCamera.mutateAsync(deletingCam.id);
              toast.success('Camera removed.');
              setDeletingCam(null);
            }}
          />
        </>
      )}
    </div>
  );
}
