import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
import { Controller, useForm } from 'react-hook-form';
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
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LocationPickerInput } from '@/modules/shared/components/common/LocationPickerInput';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import {
  useCreateOrganization,
  useDeleteOrganization,
  useOrganizations,
  useUpdateOrganization,
  useUpdateOrganizationStatus,
} from '@/modules/super-admin/queries/organizationQueries';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import type { EntityStatus, EquipmentType, Organization } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDate } from '@/modules/shared/utils/formatters';

const orgSchema = z.object({
  name: z.string().trim().min(2, 'Organization name is required'),
  contactPerson: z.string(),
  phone: z.string(),
  address: z.string(),
  status: z.enum(['Active', 'Inactive']),
});

type OrgFormValues = z.infer<typeof orgSchema>;

export function OrganizationsPage({ defaultOpenAdd = false }: { defaultOpenAdd?: boolean }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [pendingEditValues, setPendingEditValues] = useState<OrgFormValues | null>(null);
  const [togglingOrg, setTogglingOrg] = useState<Organization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useOrganizations({
    page,
    pageSize: 10,
    search: debouncedSearch,
    status: statusFilter,
    sortBy,
    sortOrder,
  });

  const { data: allOrgsSummary } = useOrganizations({ page: 1, pageSize: 100, status: 'all' });
  const { data: allSitesData } = useSites({ pageSize: 500 });
  const { data: allCamerasData } = useCameras({ pageSize: 500 });

  const allSites = allSitesData?.items ?? [];
  const allCameras = allCamerasData?.items ?? [];

  const getOrgSiteCount = (orgId: string) =>
    allSites.filter((s) => s.organizationId === orgId).length;

  const getOrgEquipmentTypes = (orgId: string): EquipmentType[] => {
    const types = new Set<EquipmentType>();
    allSites
      .filter((s) => s.organizationId === orgId)
      .forEach((s) => s.equipmentTypes?.forEach((t) => types.add(t)));
    allCameras
      .filter((c) => c.organizationId === orgId && c.equipmentType)
      .forEach((c) => {
        if (c.equipmentType) types.add(c.equipmentType);
      });
    return Array.from(types);
  };

  const totalOrganizations = allOrgsSummary?.total ?? data?.total ?? 0;
  const activeOrganizations = (allOrgsSummary?.items ?? []).filter((o) => o.status === 'Active').length;
  const inactiveOrganizations = totalOrganizations - activeOrganizations;

  const createOrg = useCreateOrganization();
  const updateOrg = useUpdateOrganization();
  const updateOrgStatus = useUpdateOrganizationStatus();
  const deleteOrg = useDeleteOrganization();

  const {
    control,
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(orgSchema),
    defaultValues: {
      name: '',
      contactPerson: '',
      phone: '',
      address: '',
      status: 'Active',
    },
  });

  const openCreateModal = () => {
    setEditingOrg(null);
    reset({
      name: '',
      contactPerson: '',
      phone: '',
      address: '',
      status: 'Active',
    });
    setFormOpen(true);
  };

  const openEditModal = (org: Organization) => {
    setEditingOrg(org);
    reset({
      name: org.name,
      contactPerson: org.contactPerson,
      phone: org.phone,
      address: org.address,
      status: org.status,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: OrgFormValues) => {
    if (editingOrg) {
      setPendingEditValues(values);
      return;
    }
    try {
      await createOrg.mutateAsync({ name: values.name });
      setFormOpen(false);
      setSuccessInfo({
        title: 'Organization Created',
        message: `"${values.name}" has been created successfully.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Failed to save organization.'));
    }
  };

  const confirmEdit = async () => {
    if (!editingOrg || !pendingEditValues) return;
    try {
      await updateOrg.mutateAsync({
        id: editingOrg.id,
        payload: { name: pendingEditValues.name },
      });
      setPendingEditValues(null);
      setFormOpen(false);
      setSuccessInfo({
        title: 'Organization Updated',
        message: `"${pendingEditValues.name}" has been updated successfully.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Failed to save organization.'));
    }
  };

  const confirmToggleStatus = async () => {
    if (!togglingOrg) return;
    const nextIsActive = togglingOrg.status !== 'Active';
    const nextStatus: EntityStatus = nextIsActive ? 'Active' : 'Inactive';
    try {
      await updateOrgStatus.mutateAsync({ id: togglingOrg.id, isActive: nextIsActive });
      const orgName = togglingOrg.name;
      setTogglingOrg(null);
      setSuccessInfo({
        title: 'Status Updated',
        message: `"${orgName}" is now ${nextStatus}.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update organization status.'));
    }
  };

  const handleDelete = async () => {
    if (!deletingOrg) return;
    try {
      await deleteOrg.mutateAsync(deletingOrg.id);
      const orgName = deletingOrg.name;
      setDeletingOrg(null);
      setSuccessInfo({
        title: 'Organization Deleted',
        message: `"${orgName}" has been deleted.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Failed to delete organization.'));
    }
  };

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const columns: ColumnDef<Organization>[] = [
    {
      key: 'name',
      header: 'Organization',
      sortable: true,
      render: (org) => (
        <div className="flex items-center gap-2.5">
          <div>
            <p className="font-semibold text-slate-900">{org.name}</p>
            <p className="text-xs text-slate-500">{org.id}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'contactPerson',
      header: 'Contact Person',
      sortable: true,
      render: (org) => (
        <p className="text-sm text-slate-900">{org.contactPerson}</p>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (org) => <span className="text-xs text-slate-600">{org.phone}</span>,
    },
    {
      key: 'sites',
      header: 'Sites',
      render: (org) => {
        const count = getOrgSiteCount(org.id);
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
            {count} {count === 1 ? 'Site' : 'Sites'}
          </span>
        );
      },
    },
    {
      key: 'equipment',
      header: 'Equipment',
      render: (org) => {
        const eqTypes = getOrgEquipmentTypes(org.id);
        return eqTypes.length > 0 ? (
          <EquipmentBadge equipmentTypes={eqTypes} />
        ) : (
          <span className="text-xs text-slate-400">None</span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (org) => <StatusBadge status={org.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      render: (org) => <span className="text-xs text-slate-500">{formatDate(org.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (org) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            title="View details"
            onClick={() => navigate(ROUTES.SUPER_ADMIN.ORGANIZATION_DETAILS(org.id))}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditModal(org)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title={org.status === 'Active' ? 'Deactivate' : 'Activate'}
            onClick={() => setTogglingOrg(org)}
          >
            <Power className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Delete"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setDeletingOrg(org)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization Management"
        description="Create, edit, and manage customer organizations and platform access."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.SUPER_ADMIN.DASHBOARD },
          { label: 'Organizations' },
        ]}
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add Organization
          </Button>
        }
      />

      {/* Summary StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Organizations"
          value={totalOrganizations}
          subtitle={`${activeOrganizations} active`}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Inactive Organizations"
          value={inactiveOrganizations}
          subtitle="Suspended or pending setup"
          icon={<MapPin className="h-5 w-5" />}
          accentColor="warning"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search organizations by name or contact..."
          className="w-full sm:max-w-sm"
        />
        <FilterDropdown
          value={statusFilter}
          onChange={(v) => {
            setStatusFilter(v);
            setPage(1);
          }}
          allLabel="All Statuses"
          options={[
            { label: 'Active', value: 'active' },
            { label: 'Inactive', value: 'inactive' },
          ]}
          className="w-full sm:w-44"
        />
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(o) => o.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load organizations.')}
        onRetry={() => void refetch()}
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        emptyTitle={
          debouncedSearch ? 'No organizations match your search' : 'No organizations found'
        }
        onRowClick={(o) => navigate(ROUTES.SUPER_ADMIN.ORGANIZATION_DETAILS(o.id))}
      />

      {/* Add / Edit Dialog */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editingOrg ? 'Edit Organization' : 'Add Organization'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="org-name">Organization Name</Label>
              <Input id="org-name" {...register('name')} />
              {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="org-contact">Contact Person</Label>
                <Input id="org-contact" {...register('contactPerson')} />
                {errors.contactPerson && (
                  <p className="text-xs text-red-600">{errors.contactPerson.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="org-phone">Phone</Label>
                <Input id="org-phone" {...register('phone')} />
                {errors.phone && <p className="text-xs text-red-600">{errors.phone.message}</p>}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-address">Address</Label>
              <Controller
                control={control}
                name="address"
                render={({ field }) => (
                  <LocationPickerInput
                    id="org-address"
                    value={field.value}
                    onChange={field.onChange}
                  />
                )}
              />
              {errors.address && <p className="text-xs text-red-600">{errors.address.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-status">Status</Label>
              <Select
                id="org-status"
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
              <Button type="submit" disabled={createOrg.isPending || updateOrg.isPending}>
                {editingOrg ? 'Save Changes' : 'Create Organization'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingEditValues)}
        onOpenChange={(open) => !open && setPendingEditValues(null)}
        title="Confirm Organization Update"
        description={`Are you sure you want to save changes to "${editingOrg?.name}"?`}
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateOrg.isPending}
        onConfirm={confirmEdit}
      />

      <ConfirmDialog
        open={Boolean(togglingOrg)}
        onOpenChange={(open) => !open && setTogglingOrg(null)}
        title="Confirm Status Change"
        description={`Are you sure you want to ${
          togglingOrg?.status === 'Active' ? 'deactivate' : 'activate'
        } "${togglingOrg?.name}"?`}
        confirmLabel={togglingOrg?.status === 'Active' ? 'Deactivate' : 'Activate'}
        variant="warning"
        isLoading={updateOrgStatus.isPending}
        onConfirm={confirmToggleStatus}
      />

      <ConfirmDialog
        open={Boolean(deletingOrg)}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
        title="Delete Organization"
        description={`Are you sure you want to delete "${deletingOrg?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteOrg.isPending}
        onConfirm={handleDelete}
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
