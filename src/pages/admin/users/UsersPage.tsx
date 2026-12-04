import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Plus, Power, Trash2, UserCheck } from 'lucide-react';
import { useForm } from 'react-hook-form';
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
import { useSites } from '@/queries/siteQueries';
import { useCreateUser, useDeleteUser, useRoles, useUpdateUser, useUsers } from '@/queries/userQueries';
import type { EntityStatus, User, UserRoleName } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDate } from '@/utils/formatters';

const userSchema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  username: z.string().min(3, 'Username must be at least 3 characters'),
  password: z.string().optional(),
  phone: z.string().min(6, 'Phone number is required'),
  organizationId: z.string().optional(),
  role: z.enum(['Super Admin', 'Admin', 'Customer Admin', 'Site Manager', 'Viewer']),
  status: z.enum(['Active', 'Inactive']),
});

type UserFormValues = z.infer<typeof userSchema>;

export function UsersPage({ defaultOpenAdd = false }: { defaultOpenAdd?: boolean }) {
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [selectedSiteIds, setSelectedSiteIds] = useState<string[]>([]);

  useEffect(() => {
    if (defaultOpenAdd) {
      setEditingUser(null);
      setFormOpen(true);
    }
  }, [defaultOpenAdd]);

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({ pageSize: 100 });
  const { data: roles = [] } = useRoles();
  const orgs = orgsData?.items ?? [];
  const sites = sitesData?.items ?? [];

  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    pageSize: 8,
    search,
    organizationId: orgFilter,
    status: statusFilter,
  });

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullName: '',
      username: '',
      password: '',
      phone: '',
      organizationId: 'org-001',
      role: 'Site Manager',
      status: 'Active',
    },
  });

  const watchedOrgId = watch('organizationId');
  const watchedRole = watch('role');
  const isSuperAdminRole = watchedRole === 'Super Admin';
  const orgSites = sites.filter((s) => s.organizationId === watchedOrgId);

  const openCreateModal = () => {
    setEditingUser(null);
    setSelectedSiteIds([]);
    reset({
      fullName: '',
      username: '',
      password: '',
      phone: '',
      organizationId: orgs[0]?.id ?? 'org-001',
      role: 'Site Manager',
      status: 'Active',
    });
    setFormOpen(true);
  };

  const openEditModal = (u: User) => {
    setEditingUser(u);
    setSelectedSiteIds(u.assignedSiteIds);
    reset({
      fullName: u.fullName,
      username: u.username,
      password: '',
      phone: u.phone,
      organizationId: u.organizationId,
      role: u.role,
      status: u.status,
    });
    setFormOpen(true);
  };

  const toggleSiteSelection = (siteId: string) => {
    setSelectedSiteIds((prev) =>
      prev.includes(siteId) ? prev.filter((id) => id !== siteId) : [...prev, siteId]
    );
  };

  const onSubmit = async (values: UserFormValues) => {
    if (!editingUser && (!values.password || values.password.length < 6)) {
      toast.error('Password must be at least 6 characters for a new user.');
      return;
    }
    const orgIdValue = isSuperAdminRole ? '' : values.organizationId || (orgs[0]?.id ?? '');
    const siteIdsValue = isSuperAdminRole ? [] : selectedSiteIds;
    const matchedRole = roles.find((r) => r.name === values.role);
    const permissions = matchedRole?.permissions ?? ['cameras:view', 'monitoring:view'];
    try {
      if (editingUser) {
        const updatePayload: Partial<User> = {
          fullName: values.fullName,
          username: values.username,
          phone: values.phone,
          organizationId: orgIdValue,
          role: values.role,
          status: values.status,
          assignedSiteIds: siteIdsValue,
          permissions,
        };
        if (values.password && values.password.trim()) {
          updatePayload.password = values.password;
        }
        await updateUser.mutateAsync({
          id: editingUser.id,
          payload: updatePayload,
        });
        toast.success('User updated successfully.');
      } else {
        await createUser.mutateAsync({
          fullName: values.fullName,
          username: values.username,
          password: values.password,
          phone: values.phone,
          organizationId: orgIdValue,
          role: values.role,
          status: values.status,
          assignedSiteIds: siteIdsValue,
          assignedCameraIds: [],
          permissions,
        });
        toast.success('User created successfully.');
      }
      setFormOpen(false);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to save user.'));
    }
  };

  const handleToggleStatus = async (u: User) => {
    const nextStatus: EntityStatus = u.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateUser.mutateAsync({ id: u.id, payload: { status: nextStatus } });
      toast.success(`User marked as ${nextStatus}.`);
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update user status.'));
    }
  };

  const columns: ColumnDef<User>[] = [
    {
      key: 'fullName',
      header: 'User',
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123B32]/10 text-[#123B32]">
            <UserCheck className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{u.fullName}</p>
            <p className="text-xs text-slate-500">@{u.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'organizationName',
      header: 'Organization',
      render: (u) => (
        <span className="text-xs text-slate-700">
          {u.role === 'Super Admin' ? 'Platform Global' : u.organizationName}
        </span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (u) => (
        <span className="inline-flex rounded-[6px] bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
          {u.role}
        </span>
      ),
    },
    {
      key: 'assignedSiteIds',
      header: 'Assigned Sites',
      render: (u) => (
        <span className="text-xs text-slate-600">
          {u.role === 'Super Admin' ? 'All Sites' : `${u.assignedSiteIds.length} sites`}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (u) => <span className="text-xs text-slate-500">{formatDate(u.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (u) => (
        <div className="flex items-center gap-1">
          <Button variant="ghost" size="icon" onClick={() => openEditModal(u)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => handleToggleStatus(u)}>
            <Power className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="text-red-600 hover:bg-red-50 hover:text-red-700"
            onClick={() => setDeletingUser(u)}
          >
            <Trash2 className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const roleOptions: Array<{ label: UserRoleName; value: UserRoleName }> = [
    { label: 'Super Admin', value: 'Super Admin' },
    { label: 'Admin', value: 'Admin' },
    { label: 'Customer Admin', value: 'Customer Admin' },
    { label: 'Site Manager', value: 'Site Manager' },
    { label: 'Viewer', value: 'Viewer' },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        description="Manage platform administrators, customer admins, site managers, and viewers."
        breadcrumbs={[{ label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD }, { label: 'Users' }]}
        actions={
          <Button onClick={openCreateModal}>
            <Plus className="h-4 w-4" />
            Add User
          </Button>
        }
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search users by name, username, or role..."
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
        keyExtractor={(u) => u.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load users.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 8}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
      />

      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>{editingUser ? 'Edit User' : 'Add User'}</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input {...register('fullName')} />
                {errors.fullName && <p className="text-xs text-red-600">{errors.fullName.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>Phone</Label>
                <Input {...register('phone')} />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input placeholder="e.g. john.doe" {...register('username')} />
                {errors.username && <p className="text-xs text-red-600">{errors.username.message}</p>}
              </div>
              <div className="space-y-1.5">
                <Label>{editingUser ? 'New Password (optional)' : 'Password'}</Label>
                <Input
                  type="password"
                  placeholder={editingUser ? 'Leave blank to keep current' : 'Min 6 characters'}
                  {...register('password')}
                />
                {errors.password && <p className="text-xs text-red-600">{errors.password.message}</p>}
              </div>
            </div>

            <div className={`grid grid-cols-1 gap-3 ${isSuperAdminRole ? 'sm:grid-cols-2' : 'sm:grid-cols-3'}`}>
              {!isSuperAdminRole && (
                <div className="space-y-1.5">
                  <Label>Organization</Label>
                  <Select
                    options={orgs.map((o) => ({ label: o.name, value: o.id }))}
                    {...register('organizationId')}
                  />
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Role</Label>
                <Select options={roleOptions} {...register('role')} />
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
            </div>

            {!isSuperAdminRole && (
              <div className="space-y-1.5">
                <Label>Assign Sites</Label>
                <div className="max-h-32 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-2 space-y-1">
                  {(orgSites.length ? orgSites : sites).map((site) => (
                    <label key={site.id} className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={selectedSiteIds.includes(site.id)}
                        onChange={() => toggleSiteSelection(site.id)}
                        className="rounded border-slate-300"
                      />
                      <span>{site.name}</span>
                    </label>
                  ))}
                </div>
              </div>
            )}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setFormOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createUser.isPending || updateUser.isPending}>
                {editingUser ? 'Save Changes' : 'Create User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
        title="Delete User"
        description={`Are you sure you want to remove "${deletingUser?.fullName}"?`}
        confirmLabel="Delete"
        isLoading={deleteUser.isPending}
        onConfirm={async () => {
          if (!deletingUser) return;
          await deleteUser.mutateAsync(deletingUser.id);
          toast.success('User deleted.');
          setDeletingUser(null);
        }}
      />
    </div>
  );
}
