import { useCallback, useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/modules/shared/components/ui/dialog';
import { Input } from '@/modules/shared/components/ui/input';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useCreateSite, useDeleteSite, useSites, useUpdateSite } from '@/modules/admin/queries/siteQueries';
import { useAppSelector } from '@/redux/hooks';
import type { EntityStatus, EquipmentType, Site } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDate } from '@/modules/shared/utils/formatters';

function toEquipmentOption(types?: EquipmentType[]): 'LIFT' | 'ESCALATOR' | 'BOTH' {
  if (!types?.length) return 'BOTH';
  const hasLift = types.includes('LIFT');
  const hasEscalator = types.includes('ESCALATOR');
  if (hasLift && hasEscalator) return 'BOTH';
  return hasEscalator ? 'ESCALATOR' : 'LIFT';
}

function fromEquipmentOption(option: 'LIFT' | 'ESCALATOR' | 'BOTH'): EquipmentType[] {
  if (option === 'BOTH') return ['LIFT', 'ESCALATOR'];
  return [option];
}

const siteSchema = z.object({
  name: z.string().min(2, 'Site name is required'),
  equipmentTypeOption: z.enum(['LIFT', 'ESCALATOR', 'BOTH'], {
    message: 'Equipment type is required',
  }),
  address: z.string().min(3, 'Address is required'),
  city: z.string().min(2, 'City is required'),
  state: z.string().min(2, 'State is required'),
  country: z.string().min(2, 'Country is required'),
  contactPerson: z.string().min(2, 'Contact person is required'),
  contactNumber: z.string().min(6, 'Contact number is required'),
  status: z.enum(['Active', 'Inactive']),
});

type SiteFormValues = z.infer<typeof siteSchema>;

export function SitesPage({
  defaultOpenAdd = false,
  embedded = false,
  openAddSignal = 0,
}: {
  defaultOpenAdd?: boolean;
  embedded?: boolean;
  openAddSignal?: number;
}) {
  const navigate = useNavigate();
  const user = useAppSelector((s) => s.auth.user);
  const adminOrgId = user?.organizationId ?? '';
  const [search, setSearch] = useState('');
  const [equipmentFilter, setEquipmentFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [deletingSite, setDeletingSite] = useState<Site | null>(null);

  const { data, isLoading, isError, error, refetch } = useSites({
    page,
    pageSize: 8,
    search,
    organizationId: adminOrgId,
    equipmentType: equipmentFilter as 'ALL' | 'LIFT' | 'ESCALATOR',
    status: statusFilter,
  });

  const createSite = useCreateSite();
  const updateSite = useUpdateSite();
  const deleteSite = useDeleteSite();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<SiteFormValues>({
    resolver: zodResolver(siteSchema),
    defaultValues: {
      name: '',
      equipmentTypeOption: 'BOTH',
      address: '',
      city: '',
      state: '',
      country: 'USA',
      contactPerson: '',
      contactNumber: '',
      status: 'Active',
    },
  });

  const openCreateModal = useCallback(() => {
    setEditingSite(null);
    reset({
      name: '',
      equipmentTypeOption: 'BOTH',
      address: '',
      city: '',
      state: '',
      country: 'USA',
      contactPerson: '',
      contactNumber: '',
      status: 'Active',
    });
    setFormOpen(true);
  }, [reset]);

  useEffect(() => {
    if (openAddSignal > 0) {
      const timer = setTimeout(() => {
        openCreateModal();
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [openAddSignal, openCreateModal]);

  const openEditModal = (site: Site) => {
    setEditingSite(site);
    reset({
      name: site.name,
      equipmentTypeOption: toEquipmentOption(site.equipmentTypes),
      address: site.address,
      city: site.city,
      state: site.state,
      country: site.country,
      contactPerson: site.contactPerson,
      contactNumber: site.contactNumber,
      status: site.status,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: SiteFormValues) => {
    const { equipmentTypeOption, ...rest } = values;
    const payload = {
      ...rest,
      organizationId: adminOrgId,
      equipmentTypes: fromEquipmentOption(equipmentTypeOption),
    };
    try {
      if (editingSite) {
        await updateSite.mutateAsync({ id: editingSite.id, payload });
        toast.success('Site updated successfully.');
      } else {
        await createSite.mutateAsync(payload);
        toast.success('Site created successfully.');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Failed to save site.'));
    }
  };

  const handleToggleStatus = async (site: Site) => {
    const nextStatus: EntityStatus = site.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateSite.mutateAsync({ id: site.id, payload: { status: nextStatus } });
      toast.success(`Site status changed to ${nextStatus}.`);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update site status.'));
    }
  };

  const columns: ColumnDef<Site>[] = [
    {
      key: 'name',
      header: 'Site',
      render: (s) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#0EA5E9]/10 text-[#0EA5E9]">
            <MapPin className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{s.name}</p>
            <p className="text-xs text-slate-500">{s.organizationName}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'location',
      header: 'City / State',
      render: (s) => (
        <span className="text-xs text-slate-600">
          {s.city}, {s.state}, {s.country}
        </span>
      ),
    },
    {
      key: 'equipmentTypes',
      header: 'Equipment Type',
      render: (s) => <EquipmentBadge equipmentTypes={s.equipmentTypes} />,
    },
    {
      key: 'cameraCount',
      header: 'Cameras',
      render: (s) => <span className="font-semibold text-slate-800">{s.cameraCount}</span>,
    },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (s) => <span className="text-xs text-slate-500">{formatDate(s.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (s) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" onClick={() => navigate(ROUTES.ADMIN.SITE_DETAILS(s.id))}>
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => openEditModal(s)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleToggleStatus(s)}>
            <Power className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setDeletingSite(s)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      {!embedded && (
        <PageHeader
          title="Site Management"
          description="Manage physical sites, malls, transit hubs, and facilities assigned to organizations."
          breadcrumbs={[{ label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD }, { label: 'Sites' }]}
          actions={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Site
            </Button>
          }
        />
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search sites by name, city, or organization..."
          className="w-full sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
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
              { label: 'Active', value: 'Active' },
              { label: 'Inactive', value: 'Inactive' },
            ]}
            className="w-36"
          />
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(s) => s.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load sites.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 8}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(s) => navigate(ROUTES.ADMIN.SITE_DETAILS(s.id))}
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingSite ? 'Edit Site' : 'Add Site'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="space-y-1.5">
              <Label>Site Name</Label>
              <Input {...register('name')} />
              {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label>Equipment Type *</Label>
              <Select
                options={[
                  { label: 'Lift', value: 'LIFT' },
                  { label: 'Escalator', value: 'ESCALATOR' },
                  { label: 'Both (Lift & Escalator)', value: 'BOTH' },
                ]}
                {...register('equipmentTypeOption')}
              />
              {errors.equipmentTypeOption && (
                <p className="text-xs text-red-600">{errors.equipmentTypeOption.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label>Address</Label>
              <Input {...register('address')} />
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div className="space-y-1.5">
                <Label>City</Label>
                <Input {...register('city')} />
              </div>
              <div className="space-y-1.5">
                <Label>State</Label>
                <Input {...register('state')} />
              </div>
              <div className="space-y-1.5">
                <Label>Country</Label>
                <Input {...register('country')} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1.5">
                <Label>Contact Person</Label>
                <Input {...register('contactPerson')} />
              </div>
              <div className="space-y-1.5">
                <Label>Contact Number</Label>
                <Input {...register('contactNumber')} />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Status</Label>
              <Select
                options={[
                  { label: 'Active', value: 'Active' },
                  { label: 'Inactive', value: 'Inactive' },
                ]}
                {...register('status')}
              />
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createSite.isPending || updateSite.isPending}>
                {editingSite ? 'Save Changes' : 'Create Site'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingSite)}
        onOpenChange={(open) => !open && setDeletingSite(null)}
        title="Delete Site"
        description={`Are you sure you want to remove "${deletingSite?.name}"?`}
        confirmLabel="Delete"
        isLoading={deleteSite.isPending}
        onConfirm={async () => {
          if (!deletingSite) return;
          await deleteSite.mutateAsync(deletingSite.id);
          toast.success('Site deleted.');
          setDeletingSite(null);
        }}
      />
    </div>
  );
}
