import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Plus, Power, Trash2 } from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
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
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { AdminsTab } from '@/modules/super-admin/pages/users/AdminsTab';
import { SuperAdminsTab } from '@/modules/super-admin/pages/users/SuperAdminsTab';
import { ROUTES } from '@/config/routes';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useCreateUser, useDeleteUser, useRoles, useUpdateUser, useUsers } from '@/modules/shared/queries/userQueries';
import { useAppSelector } from '@/redux/hooks';
import type { EntityStatus, User, UserRoleName } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDate } from '@/modules/shared/utils/formatters';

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

export function UsersPage({
  panelMode = 'super-admin',
  defaultOpenAdd = false,
}: {
  panelMode?: 'super-admin' | 'admin';
  defaultOpenAdd?: boolean;
}) {
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdminPanel = panelMode === 'super-admin';
  const adminOrgId = currentUser?.organizationId ?? '';

  const [userTab, setUserTab] = useState<'super-admins' | 'admins' | 'org-users'>(
    isSuperAdminPanel ? 'super-admins' : 'org-users'
  );
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState(isSuperAdminPanel ? 'ALL' : adminOrgId);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [formOpen, setFormOpen] = useState(defaultOpenAdd);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [pendingEditPayload, setPendingEditPayload] = useState<{
    id: string;
    fullName: string;
    payload: Partial<User>;
  } | null>(null);
  const [togglingUser, setTogglingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);
  const [selectedSiteIds, setSelectedSiteIds] = useState<string[]>([]);

  const { data: orgsData } = useOrganizations({ pageSize: 100 });
  const { data: sitesData } = useSites({
    organizationId: isSuperAdminPanel ? undefined : adminOrgId,
    pageSize: 100,
  });
  const { data: roles = [] } = useRoles();
  const orgs = orgsData?.items ?? [];
  const sites = sitesData?.items ?? [];

  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    pageSize: 8,
    search,
    organizationId: isSuperAdminPanel ? orgFilter : adminOrgId,
    status: statusFilter,
  });

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const deleteUser = useDeleteUser();

  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(userSchema),
    defaultValues: {
      fullName: '',
      username: '',
      password: '',
      phone: '',
      organizationId: isSuperAdminPanel ? 'org-001' : adminOrgId,
      role: isSuperAdminPanel ? 'Admin' : 'Site Manager',
      status: 'Active',
    },
  });

  const watchedOrgId = useWatch({ control, name: 'organizationId' });
  const watchedRole = useWatch({ control, name: 'role' });
  const isSuperAdminRole = watchedRole === 'Super Admin';
  const isAdminRole = watchedRole === 'Admin';
  const orgSites = sites.filter((s) => s.organizationId === (isSuperAdminPanel ? watchedOrgId : adminOrgId));

  const openCreateModal = () => {
    setEditingUser(null);
    setSelectedSiteIds([]);
    reset({
      fullName: '',
      username: '',
      password: '',
      phone: '',
      organizationId: isSuperAdminPanel ? (orgs[0]?.id ?? 'org-001') : adminOrgId,
      role: isSuperAdminPanel ? 'Admin' : 'Site Manager',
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
      organizationId: isSuperAdminPanel ? u.organizationId : adminOrgId,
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
    if (!isSuperAdminPanel && (values.role === 'Super Admin' || values.role === 'Admin')) {
      toast.error('Organization Admins can only create or modify standard User roles.');
      return;
    }

    const orgIdValue = isSuperAdminRole
      ? ''
      : isSuperAdminPanel
      ? values.organizationId || (orgs[0]?.id ?? '')
      : adminOrgId;
    const siteIdsValue = isSuperAdminRole || isAdminRole ? [] : selectedSiteIds;

    const matchedRole = roles.find((r) => r.name === values.role);
    const permissions = matchedRole?.permissions ?? ['cameras:view', 'monitoring:view'];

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
      setPendingEditPayload({
        id: editingUser.id,
        fullName: values.fullName,
        payload: updatePayload,
      });
      return;
    }

    try {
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
      setFormOpen(false);
      setSuccessInfo({
        title: 'User Created',
        message: `"${values.fullName}" has been created successfully.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to save user.'));
    }
  };

  const confirmEdit = async () => {
    if (!pendingEditPayload) return;
    try {
      await updateUser.mutateAsync({
        id: pendingEditPayload.id,
        payload: pendingEditPayload.payload,
      });
      const name = pendingEditPayload.fullName;
      setPendingEditPayload(null);
      setFormOpen(false);
      setSuccessInfo({
        title: 'User Updated',
        message: `"${name}" has been updated successfully.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to save user.'));
    }
  };

  const confirmToggleStatus = async () => {
    if (!togglingUser) return;
    const nextStatus: EntityStatus = togglingUser.status === 'Active' ? 'Inactive' : 'Active';
    try {
      await updateUser.mutateAsync({ id: togglingUser.id, payload: { status: nextStatus } });
      const name = togglingUser.fullName;
      setTogglingUser(null);
      setSuccessInfo({
        title: 'User Status Updated',
        message: `"${name}" is now ${nextStatus}.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update user status.'));
    }
  };

  const visibleUsers = (data?.items ?? []).filter(
    (u) => isSuperAdminPanel || (u.role !== 'Super Admin' && u.role !== 'Admin')
  );

  const columns: ColumnDef<User>[] = [
    {
      key: 'fullName',
      header: 'User',
      render: (u) => (
        <div className="flex items-center gap-2.5">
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
          {u.role === 'Super Admin' || u.role === 'Admin'
            ? 'Organization-wide'
            : `${u.assignedSiteIds.length} sites`}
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
          <Button variant="ghost" size="icon" onClick={() => setTogglingUser(u)}>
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

  const roleOptions: Array<{ label: UserRoleName; value: UserRoleName }> = isSuperAdminPanel
    ? [
        { label: 'Super Admin', value: 'Super Admin' },
        { label: 'Admin', value: 'Admin' },
        { label: 'Customer Admin', value: 'Customer Admin' },
        { label: 'Site Manager', value: 'Site Manager' },
        { label: 'Viewer', value: 'Viewer' },
      ]
    : [
        { label: 'Customer Admin', value: 'Customer Admin' },
        { label: 'Site Manager', value: 'Site Manager' },
        { label: 'Viewer', value: 'Viewer' },
      ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        description={
          isSuperAdminPanel
            ? 'Create platform Super Admins, Organization Admins, and standard Users.'
            : 'Create and assign monitoring users to sites within your organization.'
        }
        breadcrumbs={[
          {
            label: 'Dashboard',
            to: isSuperAdminPanel ? ROUTES.SUPER_ADMIN.DASHBOARD : ROUTES.ADMIN.DASHBOARD,
          },
          { label: 'Users' },
        ]}
        actions={
          !isSuperAdminPanel || userTab === 'org-users' ? (
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add User
            </Button>
          ) : undefined
        }
      />

      {isSuperAdminPanel ? (
        <Tabs
          value={userTab}
          onValueChange={(v) => setUserTab(v as 'super-admins' | 'admins' | 'org-users')}
          className="space-y-4"
        >
          <TabsList>
            <TabsTrigger value="super-admins">Super Admins</TabsTrigger>
            <TabsTrigger value="admins">Admins</TabsTrigger>
            <TabsTrigger value="org-users">Organization Users</TabsTrigger>
          </TabsList>

          <TabsContent value="super-admins" className="mt-0">
            <SuperAdminsTab />
          </TabsContent>

          <TabsContent value="admins" className="mt-0">
            <AdminsTab />
          </TabsContent>

          <TabsContent value="org-users" className="mt-0 space-y-5">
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
              data={visibleUsers}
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
          </TabsContent>
        </Tabs>
      ) : (
        <>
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
            data={visibleUsers}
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
        </>
      )}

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

            <div
              className={`grid grid-cols-1 gap-3 ${
                !isSuperAdminPanel || isSuperAdminRole ? 'sm:grid-cols-2' : 'sm:grid-cols-3'
              }`}
            >
              {isSuperAdminPanel && !isSuperAdminRole && (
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

            {!isSuperAdminRole && !isAdminRole && (
              <div className="space-y-1.5">
                <Label>Assign Sites</Label>
                <div className="max-h-32 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-2 space-y-1">
                  {orgSites.length ? (
                    orgSites.map((site) => (
                      <label
                        key={site.id}
                        className="flex items-center gap-2 text-xs text-slate-700 cursor-pointer"
                      >
                        <input
                          type="checkbox"
                          checked={selectedSiteIds.includes(site.id)}
                          onChange={() => toggleSiteSelection(site.id)}
                          className="rounded border-slate-300"
                        />
                        <span>{site.name}</span>
                      </label>
                    ))
                  ) : (
                    <p className="text-xs text-slate-400">No sites available for this organization.</p>
                  )}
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
        open={Boolean(pendingEditPayload)}
        onOpenChange={(open) => !open && setPendingEditPayload(null)}
        title="Confirm User Update"
        description={`Are you sure you want to save changes to "${pendingEditPayload?.fullName}"?`}
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateUser.isPending}
        onConfirm={confirmEdit}
      />

      <ConfirmDialog
        open={Boolean(togglingUser)}
        onOpenChange={(open) => !open && setTogglingUser(null)}
        title="Confirm User Status Change"
        description={`Are you sure you want to ${
          togglingUser?.status === 'Active' ? 'deactivate' : 'activate'
        } "${togglingUser?.fullName}"?`}
        confirmLabel={togglingUser?.status === 'Active' ? 'Deactivate' : 'Activate'}
        variant="warning"
        isLoading={updateUser.isPending}
        onConfirm={confirmToggleStatus}
      />

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
        title="Delete User"
        description={`Are you sure you want to remove "${deletingUser?.fullName}"?`}
        confirmLabel="Delete"
        isLoading={deleteUser.isPending}
        onConfirm={async () => {
          if (!deletingUser) return;
          const name = deletingUser.fullName;
          await deleteUser.mutateAsync(deletingUser.id);
          setDeletingUser(null);
          setSuccessInfo({
            title: 'User Deleted',
            message: `"${name}" has been deleted.`,
          });
        }}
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
