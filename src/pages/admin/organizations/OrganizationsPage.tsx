import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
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
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { FilterDropdown } from '@/components/common/FilterDropdown';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { StatCard } from '@/components/common/StatCard';
import { StatusBadge } from '@/components/common/StatusBadge';
import { ROUTES } from '@/config/routes';
import {
  useCreateOrganization,
  useDeleteOrganization,
  useOrganizations,
  useUpdateOrganization,
} from '@/queries/organizationQueries';
import { useSites } from '@/queries/siteQueries';
import { SitesPage } from '@/pages/admin/sites/SitesPage';
import type { EntityStatus, Organization } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDate } from '@/utils/formatters';

const orgSchema = z.object({
  name: z.string().min(2, 'Organization name is required'),
  contactPerson: z.string().min(2, 'Contact person is required'),
  email: z.string().email('Valid email is required'),
  phone: z.string().min(6, 'Phone number is required'),
  address: z.string().min(5, 'Address is required'),
  status: z.enum(['Active', 'Inactive']),
});

type OrgFormValues = z.infer<typeof orgSchema>;

export function OrganizationsPage({ defaultOpenAdd = false }: { defaultOpenAdd?: boolean }) {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'organizations' | 'sites'>('organizations');
  const [siteAddSignal, setSiteAddSignal] = useState(0);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingOrg, setEditingOrg] = useState<Organization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);

  useEffect(() => {
    if (defaultOpenAdd) {
      setEditingOrg(null);
      setFormOpen(true);
    }
  }, [defaultOpenAdd]);

  const { data, isLoading, isError, error, refetch } = useOrganizations({
    page,
    pageSize: 8,
    search,
    status: statusFilter,
    sortBy,
    sortOrder,
  });

  const { data: allOrgsSummary } = useOrganizations({ pageSize: 100 });
  const { data: allSitesSummary } = useSites({ pageSize: 100 });

  const totalOrganizations = allOrgsSummary?.total ?? data?.total ?? 0;
  const activeOrganizations = (allOrgsSummary?.items ?? []).filter((o) => o.status === 'Active').length;
  const totalSites = allSitesSummary?.total ?? 0;
  const activeSites = (allSitesSummary?.items ?? []).filter((s) => s.status === 'Active').length;

  const createOrg = useCreateOrganization();
  const updateOrg = useUpdateOrganization();
  const deleteOrg = useDeleteOrganization();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(orgSchema),
    defaultValues: {
      name: '',
      contactPerson: '',
      email: '',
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
      email: '',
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
      email: org.email,
      phone: org.phone,
      address: org.address,
      status: org.status,
    });
    setFormOpen(true);
  };

  const onSubmit = async (values: OrgFormValues) => {
    try {
      if (editingOrg) {
        await updateOrg.mutateAsync({ id: editingOrg.id, payload: values });
        toast.success('Organization updated successfully.');
      } else {
        await createOrg.mutateAsync(values);
        toast.success('Organization created successfully.');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Failed to save organization.'));
    }
  };

  const handleToggleStatus = async (org: Organization) => {
    const nextStatus: EntityStatus = org.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateOrg.mutateAsync({ id: org.id, payload: { status: nextStatus } });
      toast.success(`Organization marked as ${nextStatus}.`);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update organization status.'));
    }
  };

  const handleDelete = async () => {
    if (!deletingOrg) return;
    try {
      await deleteOrg.mutateAsync(deletingOrg.id);
      toast.success('Organization deleted.');
      setDeletingOrg(null);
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
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-[#123B32]/10 text-[#123B32]">
            <Building2 className="h-4 w-4" />
          </div>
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
        <div>
          <p className="text-sm text-slate-900">{org.contactPerson}</p>
          <p className="text-xs text-slate-500">{org.email}</p>
        </div>
      ),
    },
    {
      key: 'phone',
      header: 'Phone',
      render: (org) => <span className="text-xs text-slate-600">{org.phone}</span>,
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
            onClick={() => navigate(ROUTES.ADMIN.ORGANIZATION_DETAILS(org.id))}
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
            onClick={() => handleToggleStatus(org)}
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
        description="Manage customer organizations, contacts, sites, and platform access."
        breadcrumbs={[{ label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD }, { label: 'Organizations' }]}
        actions={
          activeTab === 'organizations' ? (
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Organization
            </Button>
          ) : (
            <Button onClick={() => setSiteAddSignal((n) => n + 1)}>
              <Plus className="h-4 w-4" />
              Add Site
            </Button>
          )
        }
      />

      {/* Summary StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Organizations"
          value={totalOrganizations}
          subtitle={`${activeOrganizations} active organizations`}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
          onClick={() => setActiveTab('organizations')}
        />
        <StatCard
          title="Total Sites"
          value={totalSites}
          subtitle={`${activeSites} active sites across organizations`}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="accent"
          onClick={() => setActiveTab('sites')}
        />
      </div>

      <Tabs
        value={activeTab}
        onValueChange={(v) => setActiveTab(v as 'organizations' | 'sites')}
        className="space-y-4"
      >
        <TabsList>
          <TabsTrigger value="organizations">Organizations ({totalOrganizations})</TabsTrigger>
          <TabsTrigger value="sites">Site Management ({totalSites})</TabsTrigger>
        </TabsList>

        <TabsContent value="organizations" className="space-y-4 mt-0">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <SearchInput
              value={search}
              onChange={(v) => {
                setSearch(v);
                setPage(1);
              }}
              placeholder="Search organizations by name, contact, or email..."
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
                { label: 'Active', value: 'Active' },
                { label: 'Inactive', value: 'Inactive' },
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
            pageSize={data?.pageSize ?? 8}
            total={data?.total ?? 0}
            totalPages={data?.totalPages ?? 1}
            onPageChange={setPage}
            onRowClick={(o) => navigate(ROUTES.ADMIN.ORGANIZATION_DETAILS(o.id))}
          />
        </TabsContent>

        <TabsContent value="sites" className="mt-0">
          <SitesPage embedded openAddSignal={siteAddSignal} />
        </TabsContent>
      </Tabs>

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
              <Label htmlFor="org-email">Email</Label>
              <Input id="org-email" type="email" {...register('email')} />
              {errors.email && <p className="text-xs text-red-600">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="org-address">Address</Label>
              <Input id="org-address" {...register('address')} />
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
        open={Boolean(deletingOrg)}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
        title="Delete Organization"
        description={`Are you sure you want to delete "${deletingOrg?.name}"? This action cannot be undone.`}
        confirmLabel="Delete"
        isLoading={deleteOrg.isPending}
        onConfirm={handleDelete}
      />
    </div>
  );
}
