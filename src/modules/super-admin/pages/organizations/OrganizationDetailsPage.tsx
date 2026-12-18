import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Camera, MapPin, Plus, ShieldCheck, Users } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/modules/shared/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useCameras, useCreateCamera } from '@/modules/shared/queries/cameraQueries';
import { useOrganization } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';
import { useAppSelector } from '@/redux/hooks';

const addCameraSchema = z.object({
  name: z.string().min(2, 'Camera name is required'),
  referenceId: z.string().min(2, 'Reference ID is required'),
  siteId: z.string().optional(),
  location: z.string().min(2, 'Location is required'),
  cameraType: z.string().min(2, 'Camera type is required'),
  equipmentType: z.enum(['LIFT', 'ESCALATOR']),
  streamReference: z.string().min(4, 'Stream reference is required'),
  connectionStatus: z.enum(['Online', 'Offline', 'Connecting', 'Unknown']),
  aiProcessingStatus: z.enum(['Processing', 'Not Processing', 'Error', 'Unknown']),
  installationDate: z.string().min(4, 'Installation date is required'),
});

type AddCameraValues = z.infer<typeof addCameraSchema>;

export function OrganizationDetailsPage() {
  const { id = '' } = useParams();
  const navigate = useNavigate();
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdmin = currentUser?.role === 'Super Admin';

  const { data: org, isLoading, isError, error, refetch } = useOrganization(id);
  const { data: sitesData } = useSites({ organizationId: id, pageSize: 50 });
  const { data: camerasData } = useCameras({ organizationId: id, pageSize: 50 });
  const { data: usersData } = useUsers({ organizationId: id, pageSize: 50 });

  const createCamera = useCreateCamera();

  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const cameraForm = useForm<AddCameraValues>({
    resolver: zodResolver(addCameraSchema),
    defaultValues: {
      name: '',
      referenceId: '',
      siteId: '',
      location: '',
      cameraType: 'Fixed Dome 4K',
      equipmentType: 'LIFT',
      streamReference: 'stream://edge-relay/live/cam-new',
      connectionStatus: 'Online',
      aiProcessingStatus: 'Processing',
      installationDate: '',
    },
  });

  if (isLoading) return <LoadingSkeleton rows={6} />;
  if (isError || !org) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load organization details.')}
        onRetry={() => void refetch()}
      />
    );
  }

  const sites = sitesData?.items ?? [];
  const cameras = camerasData?.items ?? [];
  const users = usersData?.items ?? [];
  const onlineCount = cameras.filter((c) => c.connectionStatus === 'Online').length;

  const openAddCamera = () => {
    cameraForm.reset({
      name: '',
      referenceId: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
      siteId: sites[0]?.id ?? '',
      location: '',
      cameraType: 'Fixed Dome 4K',
      equipmentType: 'LIFT',
      streamReference: 'stream://edge-relay/live/cam-new',
      connectionStatus: 'Online',
      aiProcessingStatus: 'Processing',
      installationDate: new Date().toISOString().slice(0, 10),
    });
    setCameraModalOpen(true);
  };

  const handleCreateCamera = async (values: AddCameraValues) => {
    try {
      await createCamera.mutateAsync({
        ...values,
        organizationId: org.id,
        siteId: values.siteId || '',
        streamFormat: 'hls',
        lastConnectedTime: new Date().toISOString(),
        isActive: true,
      });
      setCameraModalOpen(false);
      setSuccessInfo({
        title: 'Camera Registered',
        message: `"${values.name}" has been added to ${org.name}.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to register camera.'));
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={org.name}
        description={`Organization ID: ${org.id} • Created ${formatDate(org.createdAt)}`}
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.SUPER_ADMIN.DASHBOARD },
          { label: 'Organizations', to: ROUTES.SUPER_ADMIN.ORGANIZATIONS },
          { label: org.name },
        ]}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {isSuperAdmin && (
              <Button onClick={openAddCamera}>
                <Plus className="h-4 w-4" />
                Add Camera
              </Button>
            )}
            <Button variant="outline" onClick={() => navigate(ROUTES.SUPER_ADMIN.ORGANIZATIONS)}>
              <ArrowLeft className="h-4 w-4" />
              Back to Organizations
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Total Places"
          value={org.totalPlaces ?? org.places?.length ?? sites.length}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
        />
        <StatCard
          title="Total Users"
          value={org.totalUsers ?? users.length}
          icon={<Users className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Total Admins"
          value={org.totalAdmins ?? 0}
          icon={<ShieldCheck className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Active Devices"
          value={org.activeDevices ?? onlineCount}
          subtitle={`${cameras.length} total`}
          icon={<Camera className="h-5 w-5" />}
          accentColor="secondary"
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Organization Profile</CardTitle>
          <StatusBadge status={org.status} />
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 sm:grid-cols-3 text-sm">
          <div>
            <p className="text-xs text-slate-500">Contact Person</p>
            <p className="font-medium text-slate-900">{org.contactPerson}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Phone</p>
            <p className="font-medium text-slate-900">{org.phone}</p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Address</p>
            <p className="font-medium text-slate-900">{org.address}</p>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>
              Locations ({org.places ? org.places.length : sites.length})
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {org.places ? (
              org.places.length > 0 ? (
                org.places.map((place) => (
                  <div
                    key={place.id}
                    className="flex flex-col gap-2 rounded-[8px] border border-[#E2E8F0] p-3 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">{place.name}</p>
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          {place.type}
                        </span>
                        {place.underMaintenance && (
                          <span className="rounded bg-amber-50 border border-amber-200 px-1.5 py-0.5 text-[10px] font-medium text-amber-700">
                            Maintenance
                            {place.maintenanceSince
                              ? ` since ${formatDateTime(place.maintenanceSince)}`
                              : ''}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500">
                        {[place.address, place.city].filter(Boolean).join(', ') || 'No address'} •{' '}
                        {place.activeDevices} active{' '}
                        {place.activeDevices === 1 ? 'device' : 'devices'}
                      </p>
                    </div>
                    <StatusBadge status={place.isActive ? 'Active' : 'Inactive'} />
                  </div>
                ))
              ) : (
                <p className="text-xs text-slate-400">No locations in this organization.</p>
              )
            ) : (
              sites.map((site) => (
                <div
                  key={site.id}
                  className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] p-3"
                >
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{site.name}</p>
                    <p className="text-xs text-slate-500">
                      {site.city}, {site.state} • {site.cameraCount} cameras
                    </p>
                  </div>
                  <StatusBadge status={site.status} />
                </div>
              ))
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Cameras ({cameras.length})</CardTitle>
            {isSuperAdmin && (
              <Button size="sm" variant="outline" onClick={openAddCamera}>
                <Plus className="h-3.5 w-3.5" />
                Add Camera
              </Button>
            )}
          </CardHeader>
          <CardContent className="space-y-2.5">
            {cameras.map((cam) => (
              <div
                key={cam.id}
                onClick={() => navigate(ROUTES.SUPER_ADMIN.CAMERA_DETAILS(cam.id))}
                className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] p-3 hover:bg-slate-50 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">{cam.name}</p>
                  <p className="text-xs text-slate-500">{cam.location}</p>
                </div>
                <StatusBadge status={cam.connectionStatus} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Add Camera Modal */}
      <Dialog open={cameraModalOpen} onOpenChange={setCameraModalOpen}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>Add Camera to {org.name}</DialogTitle>
          </DialogHeader>
          <form onSubmit={cameraForm.handleSubmit(handleCreateCamera)} autoComplete="off" className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Camera Name</Label>
                <Input {...cameraForm.register('name')} />
                {cameraForm.formState.errors.name && (
                  <p className="text-xs text-red-600">{cameraForm.formState.errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Camera Reference ID</Label>
                <Input {...cameraForm.register('referenceId')} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Assign to Site (Optional)</Label>
                <Select
                  options={[
                    { label: 'Unassigned', value: '' },
                    ...sites.map((s) => ({ label: s.name, value: s.id })),
                  ]}
                  {...cameraForm.register('siteId')}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Equipment Type</Label>
                <Select
                  options={[
                    { label: 'Lift', value: 'LIFT' },
                    { label: 'Escalator', value: 'ESCALATOR' },
                  ]}
                  {...cameraForm.register('equipmentType')}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Location</Label>
                <Input placeholder="Enter camera location" {...cameraForm.register('location')} />
                {cameraForm.formState.errors.location && (
                  <p className="text-xs text-red-600">
                    {cameraForm.formState.errors.location.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Camera Type</Label>
                <Input {...cameraForm.register('cameraType')} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Stream Reference (supplied by R&amp;D / Backend)</Label>
              <Input {...cameraForm.register('streamReference')} />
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
                  {...cameraForm.register('connectionStatus')}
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
                  {...cameraForm.register('aiProcessingStatus')}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Installation Date</Label>
                <Input type="date" {...cameraForm.register('installationDate')} />
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCameraModalOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createCamera.isPending}>
                Register Camera
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <SuccessDialog
        open={Boolean(successInfo)}
        onOpenChange={(open) => !open && setSuccessInfo(null)}
        title={successInfo?.title}
        message={successInfo?.message ?? ''}
      />
    </div>
  );
}
