import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select } from '@/components/ui/select';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import { useOrganizations } from '@/queries/organizationQueries';
import { useCreateSite, useDeleteSite, useSites, useUpdateSite } from '@/queries/siteQueries';
import type { EntityStatus, Site } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDate } from '@/utils/formatters';

const siteSchema = z.object({
  name: z.string().min(2, 'Site name is required'),
  organizationId: z.string().min(1, 'Organization is required'),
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
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingSite, setEditingSite] = useState<Site | null>(null);
  const [deletingSite, setDeletingSite] = useState<Site | null>(null);

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const orgs = orgsData?.items ?? [];

  useEffect(() => {
    if (defaultOpenAdd) {
      setEditingSite(null);
      setFormOpen(true);
    }
  }, [defaultOpenAdd]);

  useEffect(() => {
    if (openAddSignal > 0) {
      openCreateModal();
    }
  }, [openAddSignal]);

  const { data, isLoading, isError, error, refetch } = useSites({
    page,
    pageSize: 8,
    search,
    organizationId: orgFilter,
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
      organizationId: orgs[0]?.id ?? 'org-001',
      address: '',
      city: '',
      state: '',
      country: 'USA',
      contactPerson: '',
      contactNumber: '',
      status: 'Active',
    },
  });

  const openCreateModal = () => {
    setEditingSite(null);
    reset({
      name: '',
      organizationId: orgs[0]?.id ?? 'org-001',
      address: '',
      city: '',
      state: '',
      country: 'USA',
      contactPerson: '',
      contactNumber: '',
      status: 'Active',
    });
    setFormOpen(true);
  };

  const openEditModal = (site: Site) => {
    setEditingSite(site);
    reset({
      name: site.name,
      organizationId: site.organizationId,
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
    try {
      if (editingSite) {
        await updateSite.mutateAsync({ id: editingSite.id, payload: values });
        toast.success('Site updated successfully.');
      } else {
        await createSite.mutateAsync(values);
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
            value={orgFilter}
            onChange={(v) => {
              setOrgFilter(v);
              setPage(1);
            }}
            allLabel="All Organizations"
            options={orgs.map((o) => ({ label: o.name, value: o.id }))}
            className="w-48"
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
              <Label>Organization</Label>
              <Select
                options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                {...register('organizationId')}
              />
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
