import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Eye, EyeOff, KeyRound, Plus, Power, Users as UsersIcon } from 'lucide-react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { Button } from '@/modules/shared/components/ui/button';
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
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { AdminsTab } from '@/modules/super-admin/pages/users/AdminsTab';
import { SuperAdminsTab } from '@/modules/super-admin/pages/users/SuperAdminsTab';
import { ROUTES } from '@/config/routes';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import {
  useCreateUser,
  useResetUserPassword,
  useUpdateUser,
  useUpdateUserStatus,
  useUser,
  useUsers,
} from '@/modules/shared/queries/userQueries';
import { getUserErrorMessage } from '@/modules/shared/services/userService';
import { useAppSelector } from '@/redux/hooks';
import type { UpdateUserPayload, User, UserAccessType } from '@/modules/shared/types';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';

const USERNAME_REGEX = /^[a-z0-9._-]+$/;

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, 'Username must be at least 3 characters')
    .max(30, 'Username must be at most 30 characters')
    .regex(
      USERNAME_REGEX,
      'Username may contain only lowercase letters, numbers, dots, underscores, and hyphens'
    ),
  password: z
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(64, 'Password must be at most 64 characters'),
  orgId: z.string().min(1, 'Please select an organization'),
  accessType: z.enum(['ALL', 'SELECTED']),
});

const editUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name must be at most 100 characters'),
  accessType: z.enum(['ALL', 'SELECTED']),
});

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(6, 'New password must be at least 6 characters')
    .max(64, 'New password must be at most 64 characters'),
});

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type EditUserFormValues = z.infer<typeof editUserSchema>;
type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

export function UsersPage({
  panelMode = 'super-admin',
  defaultOpenAdd = false,
}: {
  panelMode?: 'super-admin' | 'admin';
  defaultOpenAdd?: boolean;
}) {
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdminPanel = panelMode === 'super-admin';
  const adminOrgId = currentUser?.organizationId ?? currentUser?.orgId ?? '';

  const [userTab, setUserTab] = useState<'super-admins' | 'admins' | 'org-users'>(
    isSuperAdminPanel ? 'super-admins' : 'org-users'
  );
  const [search, setSearch] = useState('');
  const [orgFilter, setOrgFilter] = useState(isSuperAdminPanel ? 'ALL' : adminOrgId);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(defaultOpenAdd);
  const [showCreatePassword, setShowCreatePassword] = useState(false);

  const [editingUserId, setEditingUserId] = useState<string>('');
  const [pendingEdit, setPendingEdit] = useState<{
    id: string;
    name: string;
    payload: UpdateUserPayload;
  } | null>(null);

  const [detailUserId, setDetailUserId] = useState<string>('');
  const [togglingUser, setTogglingUser] = useState<User | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data: orgsData } = useOrganizations({ page: 1, pageSize: 100, status: 'all' });
  const orgs = orgsData?.items ?? [];
  const activeOrgs = orgs.filter((o) => o.status === 'Active');

  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    limit: 10,
    orgId: isSuperAdminPanel ? (orgFilter === 'ALL' ? undefined : orgFilter) : adminOrgId || undefined,
    status: statusFilter === 'ALL' ? 'all' : statusFilter.toLowerCase(),
  });

  const detailUserQuery = useUser(detailUserId);
  const editingUserQuery = useUser(editingUserId);

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const updateUserStatus = useUpdateUserStatus();
  const resetUserPassword = useResetUserPassword();

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      username: '',
      password: '',
      orgId: isSuperAdminPanel ? (activeOrgs[0]?.id ?? '') : adminOrgId,
      accessType: 'ALL',
    },
  });

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: '',
      accessType: 'ALL',
    },
  });

  const resetPasswordForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
    },
  });

  useEffect(() => {
    if (editingUserQuery.data) {
      editForm.reset({
        name: editingUserQuery.data.name ?? editingUserQuery.data.fullName,
        accessType: editingUserQuery.data.accessType ?? 'ALL',
      });
    }
  }, [editingUserQuery.data, editForm]);

  const openCreateModal = () => {
    setShowCreatePassword(false);
    createForm.reset({
      name: '',
      username: '',
      password: '',
      orgId: isSuperAdminPanel ? (activeOrgs[0]?.id ?? '') : adminOrgId,
      accessType: 'ALL',
    });
    setCreateOpen(true);
  };

  const openEditModal = (u: User) => {
    setPendingEdit(null);
    editForm.reset({
      name: u.name ?? u.fullName,
      accessType: u.accessType ?? 'ALL',
    });
    setEditingUserId(u.id);
  };

  const openResetPasswordModal = (u: User) => {
    setShowResetPassword(false);
    resetPasswordForm.reset({ newPassword: '' });
    setResetPasswordUser(u);
  };

  const onCreateSubmit = async (values: CreateUserFormValues) => {
    if (createUser.isPending) return;
    const resolvedOrgId = isSuperAdminPanel ? values.orgId : adminOrgId;
    if (!resolvedOrgId) {
      toast.error('Please select a valid organization.');
      return;
    }

    try {
      await createUser.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
        orgId: resolvedOrgId,
        accessType: values.accessType as UserAccessType,
      });
      setCreateOpen(false);
      createForm.reset();
      setSuccessInfo({
        title: 'User Created',
        message: `"${values.name.trim()}" has been created successfully.`,
      });
    } catch (err) {
      toast.error(getUserErrorMessage(err, 'Unable to create user.'));
    }
  };

  const onEditSubmit = (values: EditUserFormValues) => {
    if (!editingUserQuery.data) return;
    const loaded = editingUserQuery.data;
    const payload: UpdateUserPayload = {};
    const trimmedName = values.name.trim();

    if (trimmedName !== (loaded.name ?? loaded.fullName)) {
      payload.name = trimmedName;
    }
    if (values.accessType !== (loaded.accessType ?? 'ALL')) {
      payload.accessType = values.accessType;
    }

    if (Object.keys(payload).length === 0) {
      toast.info('No changes to save.');
      return;
    }

    setPendingEdit({
      id: loaded.id,
      name: trimmedName,
      payload,
    });
  };

  const confirmEdit = async () => {
    if (!pendingEdit || updateUser.isPending) return;
    try {
      await updateUser.mutateAsync({
        id: pendingEdit.id,
        payload: pendingEdit.payload,
      });
      const updatedName = pendingEdit.name;
      setPendingEdit(null);
      setEditingUserId('');
      setSuccessInfo({
        title: 'User Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      setPendingEdit(null);
      toast.error(getUserErrorMessage(err, 'Unable to update user.'));
    }
  };

  const confirmToggleStatus = async () => {
    if (!togglingUser || updateUserStatus.isPending) return;
    const currentIsActive = togglingUser.isActive ?? togglingUser.status === 'Active';
    const nextIsActive = !currentIsActive;
    try {
      await updateUserStatus.mutateAsync({
        id: togglingUser.id,
        payload: { isActive: nextIsActive },
      });
      const name = togglingUser.name ?? togglingUser.fullName;
      setTogglingUser(null);
      setSuccessInfo({
        title: 'User Status Updated',
        message: `"${name}" is now ${nextIsActive ? 'Active' : 'Inactive'}.`,
      });
    } catch (err) {
      setTogglingUser(null);
      toast.error(getUserErrorMessage(err, 'Unable to update user status.'));
    }
  };

  const onResetPasswordSubmit = async (values: ResetPasswordFormValues) => {
    if (!resetPasswordUser || resetUserPassword.isPending) return;
    try {
      const result = await resetUserPassword.mutateAsync({
        id: resetPasswordUser.id,
        payload: { newPassword: values.newPassword },
      });
      const userName = resetPasswordUser.name ?? resetPasswordUser.fullName;
      resetPasswordForm.reset({ newPassword: '' });
      setResetPasswordUser(null);
      setSuccessInfo({
        title: 'Password Reset',
        message: result?.message || `Password for "${userName}" has been reset successfully.`,
      });
    } catch (err) {
      toast.error(getUserErrorMessage(err, 'Unable to reset user password.'));
    }
  };

  const normalizedSearch = search.trim().toLowerCase();
  const visibleUsers = (data?.items ?? []).filter((u) => {
    if (!normalizedSearch) return true;
    const displayName = u.name ?? u.fullName;
    return (
      displayName.toLowerCase().includes(normalizedSearch) ||
      u.username.toLowerCase().includes(normalizedSearch) ||
      u.role.toLowerCase().includes(normalizedSearch) ||
      (u.org?.name ?? u.organizationName ?? '').toLowerCase().includes(normalizedSearch)
    );
  });

  const columns: ColumnDef<User>[] = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123B32]/10 text-[#123B32]">
            <UsersIcon className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{u.name ?? u.fullName}</p>
            <p className="text-xs text-slate-500">@{u.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'org',
      header: 'Organization',
      render: (u) => (
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-slate-700">
            {u.org?.name ?? u.organizationName ?? '—'}
          </span>
          {u.org && !u.org.isActive && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
              Inactive
            </span>
          )}
        </div>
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
      key: 'accessType',
      header: 'Access Type',
      render: (u) => (
        <span className="inline-flex rounded-[6px] border border-slate-200 bg-slate-50 px-2 py-0.5 text-xs font-medium text-slate-700">
          {u.accessType ?? 'ALL'}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: 'lastLoginAt',
      header: 'Last Login',
      render: (u) => (
        <span className="text-xs text-slate-500">
          {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'Never'}
        </span>
      ),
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
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            title="View details"
            onClick={() => setDetailUserId(u.id)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" title="Edit user" onClick={() => openEditModal(u)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Reset password"
            onClick={() => openResetPasswordModal(u)}
          >
            <KeyRound className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title={u.isActive ? 'Deactivate' : 'Activate'}
            disabled={updateUserStatus.isPending}
            onClick={() => setTogglingUser(u)}
          >
            <Power className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  const renderOrgUsersSection = () => (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Search loaded users by name, username, or organization..."
          className="w-full sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          {isSuperAdminPanel && (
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
          )}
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
        errorMessage={getUserErrorMessage(error, 'Unable to load users.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(u) => setDetailUserId(u.id)}
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        description={
          isSuperAdminPanel
            ? 'Create platform Super Admins, Organization Admins, and standard Users.'
            : 'Create and manage monitoring users within your organization.'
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

          <TabsContent value="org-users" className="mt-0">
            {renderOrgUsersSection()}
          </TabsContent>
        </Tabs>
      ) : (
        renderOrgUsersSection()
      )}

      {/* Create User Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(onCreateSubmit)} autoComplete="off" className="space-y-3.5">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input placeholder="e.g. Mall Operator" {...createForm.register('name')} />
                {createForm.formState.errors.name && (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label>Username</Label>
                <Input placeholder="e.g. operator1" {...createForm.register('username')} />
                {createForm.formState.errors.username && (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.username.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Password</Label>
              <div className="relative">
                <Input
                  type={showCreatePassword ? 'text' : 'password'}
                  placeholder="Min 6 characters"
                  className="pr-10"
                  {...createForm.register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showCreatePassword ? 'Hide password' : 'Show password'}
                >
                  {showCreatePassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {createForm.formState.errors.password && (
                <p className="text-xs text-red-600">
                  {createForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {isSuperAdminPanel && (
                <div className="space-y-1.5">
                  <Label>Organization</Label>
                  <Select
                    options={[
                      { label: 'Select organization', value: '' },
                      ...activeOrgs.map((o) => ({ label: o.name, value: o.id })),
                    ]}
                    {...createForm.register('orgId')}
                  />
                  {createForm.formState.errors.orgId && (
                    <p className="text-xs text-red-600">
                      {createForm.formState.errors.orgId.message}
                    </p>
                  )}
                </div>
              )}
              <div className="space-y-1.5">
                <Label>Access Type</Label>
                <Select
                  options={[
                    { label: 'All Sites (ALL)', value: 'ALL' },
                    { label: 'Selected Sites (SELECTED)', value: 'SELECTED' },
                  ]}
                  {...createForm.register('accessType')}
                />
                {createForm.formState.errors.accessType && (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.accessType.message}
                  </p>
                )}
              </div>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createUser.isPending}>
                {createUser.isPending ? 'Creating...' : 'Create User'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit User Modal */}
      <Dialog
        open={Boolean(editingUserId)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingUserId('');
            setPendingEdit(null);
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
          </DialogHeader>
          {editingUserQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : editingUserQuery.isError || !editingUserQuery.data ? (
            <ErrorState
              message={getUserErrorMessage(
                editingUserQuery.error,
                'Unable to load user details for editing.'
              )}
              onRetry={() => void editingUserQuery.refetch()}
            />
          ) : (
            <form onSubmit={editForm.handleSubmit(onEditSubmit)} autoComplete="off" className="space-y-3.5">
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-600 space-y-1">
                <p>
                  <span className="font-medium text-slate-800">Username:</span> @
                  {editingUserQuery.data.username}
                </p>
                <p>
                  <span className="font-medium text-slate-800">Organization:</span>{' '}
                  {editingUserQuery.data.org?.name ??
                    editingUserQuery.data.organizationName ??
                    '—'}
                </p>
              </div>

              <div className="space-y-1.5">
                <Label>Full Name</Label>
                <Input {...editForm.register('name')} />
                {editForm.formState.errors.name && (
                  <p className="text-xs text-red-600">{editForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label>Access Type</Label>
                <Select
                  options={[
                    { label: 'All Sites (ALL)', value: 'ALL' },
                    { label: 'Selected Sites (SELECTED)', value: 'SELECTED' },
                  ]}
                  {...editForm.register('accessType')}
                />
                {editForm.formState.errors.accessType && (
                  <p className="text-xs text-red-600">
                    {editForm.formState.errors.accessType.message}
                  </p>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingUserId('')}>
                  Cancel
                </Button>
                <Button type="submit" disabled={updateUser.isPending}>
                  {updateUser.isPending ? 'Saving...' : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* User Details Modal */}
      <Dialog
        open={Boolean(detailUserId)}
        onOpenChange={(open) => !open && setDetailUserId('')}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>User Details</DialogTitle>
          </DialogHeader>
          {detailUserQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : detailUserQuery.isError || !detailUserQuery.data ? (
            <ErrorState
              message={getUserErrorMessage(
                detailUserQuery.error,
                'Unable to load user details.'
              )}
              onRetry={() => void detailUserQuery.refetch()}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
                <div>
                  <p className="text-base font-semibold text-slate-900">
                    {detailUserQuery.data.name ?? detailUserQuery.data.fullName}
                  </p>
                  <p className="text-xs text-slate-500">@{detailUserQuery.data.username}</p>
                </div>
                <StatusBadge status={detailUserQuery.data.status} />
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-[8px] border border-[#E2E8F0] p-2.5">
                  <p className="text-slate-500">Role</p>
                  <p className="mt-0.5 font-medium text-slate-900">{detailUserQuery.data.role}</p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-2.5">
                  <p className="text-slate-500">Access Type</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {detailUserQuery.data.accessType ?? 'ALL'}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-2.5 col-span-2">
                  <p className="text-slate-500">Organization</p>
                  <div className="mt-0.5 flex items-center justify-between gap-2">
                    <span className="font-medium text-slate-900">
                      {detailUserQuery.data.org?.name ??
                        detailUserQuery.data.organizationName ??
                        '—'}
                    </span>
                    {detailUserQuery.data.org && (
                      <StatusBadge
                        status={detailUserQuery.data.org.isActive ? 'Active' : 'Inactive'}
                      />
                    )}
                  </div>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-2.5">
                  <p className="text-slate-500">Last Login</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {detailUserQuery.data.lastLoginAt
                      ? formatDateTime(detailUserQuery.data.lastLoginAt)
                      : 'Never'}
                  </p>
                </div>
                <div className="rounded-[8px] border border-[#E2E8F0] p-2.5">
                  <p className="text-slate-500">Created At</p>
                  <p className="mt-0.5 font-medium text-slate-900">
                    {formatDateTime(detailUserQuery.data.createdAt)}
                  </p>
                </div>
                {detailUserQuery.data.updatedAt && (
                  <div className="rounded-[8px] border border-[#E2E8F0] p-2.5 col-span-2">
                    <p className="text-slate-500">Last Updated</p>
                    <p className="mt-0.5 font-medium text-slate-900">
                      {formatDateTime(detailUserQuery.data.updatedAt)}
                    </p>
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDetailUserId('')}>
                  Close
                </Button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal */}
      <Dialog
        open={Boolean(resetPasswordUser)}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordUser(null);
            resetPasswordForm.reset({ newPassword: '' });
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset User Password</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={resetPasswordForm.handleSubmit(onResetPasswordSubmit)}
            autoComplete="off"
            className="space-y-3.5"
          >
            <p className="text-xs text-slate-600">
              Set a new password for{' '}
              <span className="font-semibold text-slate-900">
                {resetPasswordUser?.name ?? resetPasswordUser?.fullName}
              </span>{' '}
              (@{resetPasswordUser?.username}).
            </p>
            <div className="space-y-1.5">
              <Label>New Password</Label>
              <div className="relative">
                <Input
                  type={showResetPassword ? 'text' : 'password'}
                  placeholder="Enter new password (min 6 characters)"
                  className="pr-10"
                  {...resetPasswordForm.register('newPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                >
                  {showResetPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {resetPasswordForm.formState.errors.newPassword && (
                <p className="text-xs text-red-600">
                  {resetPasswordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResetPasswordUser(null);
                  resetPasswordForm.reset({ newPassword: '' });
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={resetUserPassword.isPending}>
                {resetUserPassword.isPending ? 'Resetting...' : 'Reset Password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingEdit)}
        onOpenChange={(open) => !open && setPendingEdit(null)}
        title="Confirm User Update"
        description={`Are you sure you want to save changes to "${pendingEdit?.name}"?`}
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
          (togglingUser?.isActive ?? togglingUser?.status === 'Active') ? 'deactivate' : 'activate'
        } "${togglingUser?.name ?? togglingUser?.fullName}"?`}
        confirmLabel={
          (togglingUser?.isActive ?? togglingUser?.status === 'Active')
            ? 'Deactivate'
            : 'Activate'
        }
        variant="warning"
        isLoading={updateUserStatus.isPending}
        onConfirm={confirmToggleStatus}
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
