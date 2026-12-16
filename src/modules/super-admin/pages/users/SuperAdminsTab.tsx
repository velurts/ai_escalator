import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Eye, EyeOff, Plus, Power } from 'lucide-react';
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
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import {
  useCreateSuperAdmin,
  useSuperAdmin,
  useSuperAdmins,
  useUpdateSuperAdmin,
  useUpdateSuperAdminStatus,
} from '@/modules/super-admin/queries/superAdminQueries';
import { useResetUserPassword } from '@/modules/shared/queries/userQueries';
import { getUserErrorMessage } from '@/modules/shared/services/userService';
import { getSuperAdminErrorMessage } from '@/modules/super-admin/services/superAdminService';
import type { SuperAdmin } from '@/modules/shared/types';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { useAppSelector } from '@/redux/hooks';

const USERNAME_REGEX = /^[a-z0-9._-]+$/;

const createSchema = z.object({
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
});

const editSchema = z
  .object({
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
    newPassword: z
      .string()
      .min(6, 'Password must be between 6 and 64 characters')
      .max(64, 'Password must be between 6 and 64 characters'),
  })
  .refine((data) => Boolean(data.name) || Boolean(data.username), {
    message: 'At least one field must be provided',
  });

type CreateValues = z.infer<typeof createSchema>;
type EditValues = z.infer<typeof editSchema>;

export function SuperAdminsTab() {
  const currentUser = useAppSelector((s) => s.auth.user);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [editingSAId, setEditingSAId] = useState<string>('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [pendingEdit, setPendingEdit] = useState<EditValues | null>(null);
  const [detailId, setDetailId] = useState<string>('');
  const [togglingSA, setTogglingSA] = useState<SuperAdmin | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useSuperAdmins({
    page,
    limit: 10,
    search: debouncedSearch,
    status: statusFilter === 'ALL' ? 'all' : statusFilter,
  });

  const detailQuery = useSuperAdmin(detailId);
  const editQuery = useSuperAdmin(editingSAId);
  const createMutation = useCreateSuperAdmin();
  const updateMutation = useUpdateSuperAdmin();
  const statusMutation = useUpdateSuperAdminStatus();
  const resetPasswordMutation = useResetUserPassword();

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', username: '', password: '' },
  });

  const editForm = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', username: '', newPassword: '' },
  });

  useEffect(() => {
    if (editingSAId && editQuery.data) {
      editForm.reset({
        name: editQuery.data.name,
        username: editQuery.data.username,
        newPassword: '',
      });
    }
  }, [editingSAId, editQuery.data, editForm]);

  const openCreateModal = () => {
    createForm.reset({ name: '', username: '', password: '' });
    setShowPassword(false);
    setCreateOpen(true);
  };

  const openEditModal = (sa: SuperAdmin) => {
    setPendingEdit(null);
    setShowEditPassword(false);
    editForm.reset({ name: sa.name, username: sa.username, newPassword: '' });
    setEditingSAId(sa.id);
  };

  const handleCreate = async (values: CreateValues) => {
    try {
      await createMutation.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
      });
      setCreateOpen(false);
      setSuccessInfo({
        title: 'Super Admin Created',
        message: `"${values.name.trim()}" has been created successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.status === 409) {
        createForm.setError('username', { message: 'Username already taken.' });
      }
      toast.error(getSuperAdminErrorMessage(err, 'Unable to create Super Admin account.'));
    }
  };

  const handleEditSubmit = (values: EditValues) => {
    const loadedSA = editQuery.data;
    if (!loadedSA) return;
    const hasNameChange = values.name.trim() !== loadedSA.name;
    const hasUsernameChange = values.username.trim().toLowerCase() !== loadedSA.username;
    const hasPasswordChange = Boolean(values.newPassword && values.newPassword.length > 0);
    if (!hasNameChange && !hasUsernameChange && !hasPasswordChange) {
      toast.info('No changes to save.');
      return;
    }
    setPendingEdit(values);
  };

  const confirmEdit = async () => {
    const loadedSA = editQuery.data;
    if (!loadedSA || !pendingEdit) return;
    const payload: { name?: string; username?: string } = {};
    if (pendingEdit.name.trim() !== loadedSA.name) {
      payload.name = pendingEdit.name.trim();
    }
    if (pendingEdit.username.trim().toLowerCase() !== loadedSA.username) {
      payload.username = pendingEdit.username.trim().toLowerCase();
    }

    const newPassword = pendingEdit.newPassword ?? '';
    const hasProfileUpdate = Boolean(payload.name || payload.username);
    const hasPasswordUpdate = newPassword.length > 0 && currentUser?.id !== loadedSA.id;

    try {
      if (hasProfileUpdate) {
        await updateMutation.mutateAsync({ id: loadedSA.id, payload });
      }
      if (hasPasswordUpdate) {
        await resetPasswordMutation.mutateAsync({
          id: loadedSA.id,
          payload: { newPassword },
        });
      }
      const updatedName = pendingEdit.name.trim();
      setPendingEdit(null);
      setEditingSAId('');
      setSuccessInfo({
        title: 'Super Admin Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      if (normalized.status === 409) {
        editForm.setError('username', { message: 'Username already taken.' });
      }
      setPendingEdit(null);
      if (hasProfileUpdate) {
        toast.error(getSuperAdminErrorMessage(err, 'Unable to update Super Admin account.'));
      } else {
        toast.error(getUserErrorMessage(err, 'Unable to update Super Admin password.'));
      }
    }
  };

  const handleRequestToggleStatus = (sa: SuperAdmin) => {
    if (currentUser?.id === sa.id && sa.isActive) {
      toast.error('You cannot deactivate your own Super Admin account.');
      return;
    }
    setTogglingSA(sa);
  };

  const confirmToggleStatus = async () => {
    if (!togglingSA) return;
    const nextIsActive = !togglingSA.isActive;
    try {
      await statusMutation.mutateAsync({ id: togglingSA.id, isActive: nextIsActive });
      const name = togglingSA.name;
      setTogglingSA(null);
      setSuccessInfo({
        title: 'Status Updated',
        message: `"${name}" is now ${nextIsActive ? 'Active' : 'Inactive'}.`,
      });
    } catch (err) {
      setTogglingSA(null);
      toast.error(getSuperAdminErrorMessage(err, 'Unable to update Super Admin status.'));
    }
  };

  const columns: ColumnDef<SuperAdmin>[] = [
    {
      key: 'name',
      header: 'Super Admin',
      render: (sa) => (
        <div className="flex items-center gap-2.5">
          <div>
            <p className="font-semibold text-slate-900">{sa.name}</p>
            <p className="text-xs text-slate-500">@{sa.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (sa) => (
        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-[#123B32]">
          {sa.role}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (sa) => <StatusBadge status={sa.status} />,
    },
    {
      key: 'lastLoginAt',
      header: 'Last Login',
      render: (sa) => (
        <span className="text-xs text-slate-500">
          {sa.lastLoginAt ? formatDateTime(sa.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (sa) => <span className="text-xs text-slate-500">{formatDate(sa.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (sa) => {
        const isSelf = currentUser?.id === sa.id;
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
            <Button
              variant="ghost"
              size="icon"
              title="View details"
              onClick={() => setDetailId(sa.id)}
            >
              <Eye className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditModal(sa)}>
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={
                isSelf
                  ? 'Cannot deactivate your own account'
                  : sa.isActive
                  ? 'Deactivate'
                  : 'Activate'
              }
              disabled={statusMutation.isPending || isSelf}
              onClick={() => handleRequestToggleStatus(sa)}
            >
              <Power className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2 flex-1">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Search Super Admins by name or username..."
            className="w-full lg:max-w-sm"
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
            className="w-40"
          />
        </div>
        <Button onClick={openCreateModal}>
          <Plus className="h-4 w-4" />
          Add Super Admin
        </Button>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(sa) => sa.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getSuperAdminErrorMessage(error, 'Unable to load Super Admins.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(sa) => setDetailId(sa.id)}
        emptyTitle={
          debouncedSearch ? 'No Super Admins match your search' : 'No Super Admin accounts found'
        }
      />

      {/* Create Super Admin Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create Super Admin</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(handleCreate)} autoComplete="off" className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="sa-create-name">Full Name</Label>
              <Input id="sa-create-name" placeholder="e.g. Second Super Admin" {...createForm.register('name')} />
              {createForm.formState.errors.name && (
                <p className="text-xs text-red-600">{createForm.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sa-create-username">Username</Label>
              <Input id="sa-create-username" placeholder="e.g. superadmin2" {...createForm.register('username')} />
              {createForm.formState.errors.username && (
                <p className="text-xs text-red-600">
                  {createForm.formState.errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sa-create-password">Password</Label>
              <div className="relative">
                <Input
                  id="sa-create-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="6 to 64 characters"
                  className="pr-10"
                  {...createForm.register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              {createForm.formState.errors.password && (
                <p className="text-xs text-red-600">
                  {createForm.formState.errors.password.message}
                </p>
              )}
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-[6px] px-2.5 py-1.5">
                Share the password securely, as passwords are stored as entered.
              </p>
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Super Admin'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Super Admin Modal */}
      <Dialog
        open={Boolean(editingSAId)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingSAId('');
            setPendingEdit(null);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Super Admin</DialogTitle>
          </DialogHeader>
          {editQuery.isLoading ? (
            <LoadingSkeleton rows={3} />
          ) : editQuery.isError || !editQuery.data ? (
            <ErrorState
              message={getSuperAdminErrorMessage(
                editQuery.error,
                'Unable to load Super Admin details.'
              )}
              onRetry={() => void editQuery.refetch()}
            />
          ) : (
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} autoComplete="off" className="space-y-4">
              <div className="space-y-1.5">
                <Label htmlFor="sa-edit-name">Full Name</Label>
                <Input id="sa-edit-name" {...editForm.register('name')} />
                {editForm.formState.errors.name && (
                  <p className="text-xs text-red-600">{editForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sa-edit-username">Username</Label>
                <Input id="sa-edit-username" {...editForm.register('username')} />
                {editForm.formState.errors.username && (
                  <p className="text-xs text-red-600">
                    {editForm.formState.errors.username.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="sa-edit-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="sa-edit-password"
                    type={showEditPassword ? 'text' : 'password'}
                    disabled={currentUser?.id === editQuery.data.id}
                    placeholder={
                      currentUser?.id === editQuery.data.id
                        ? 'Use Change password from user menu'
                        : 'Enter new password (6 to 64 characters)'
                    }
                    className="pr-10"
                    {...editForm.register('newPassword')}
                  />
                  <button
                    type="button"
                    disabled={currentUser?.id === editQuery.data.id}
                    onClick={() => setShowEditPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 disabled:opacity-40"
                    aria-label={showEditPassword ? 'Hide password' : 'Show password'}
                  >
                    {showEditPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {editForm.formState.errors.newPassword && (
                  <p className="text-xs text-red-600">
                    {editForm.formState.errors.newPassword.message}
                  </p>
                )}
                <p className="text-[11px] text-slate-500">
                  {currentUser?.id === editQuery.data.id
                    ? 'Use Change Password from your profile menu to update your own password.'
                    : 'Required: enter 6–64 characters to update the password.'}
                </p>
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingSAId('')}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateMutation.isPending || resetPasswordMutation.isPending}
                >
                  {updateMutation.isPending || resetPasswordMutation.isPending
                    ? 'Saving...'
                    : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Super Admin Details Modal */}
      <Dialog open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId('')}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Super Admin Details</DialogTitle>
          </DialogHeader>
          {detailQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : detailQuery.isError || !detailQuery.data ? (
            <ErrorState
              message={getSuperAdminErrorMessage(
                detailQuery.error,
                'Unable to load Super Admin details.'
              )}
              onRetry={() => void detailQuery.refetch()}
            />
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg border border-[#E2E8F0] bg-slate-50 p-3.5">
                <div>
                  <p className="text-base font-semibold text-slate-900">{detailQuery.data.name}</p>
                  <p className="text-xs text-slate-500">@{detailQuery.data.username}</p>
                </div>
                <StatusBadge status={detailQuery.data.status} />
              </div>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-sm">
                <div className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="text-xs text-slate-500">Role</p>
                  <p className="font-medium text-slate-900">{detailQuery.data.role}</p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="text-xs text-slate-500">Last Login</p>
                  <p className="font-medium text-slate-900">
                    {detailQuery.data.lastLoginAt
                      ? formatDateTime(detailQuery.data.lastLoginAt)
                      : 'Never'}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="text-xs text-slate-500">Created At</p>
                  <p className="font-medium text-slate-900">
                    {formatDateTime(detailQuery.data.createdAt)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#E2E8F0] p-3">
                  <p className="text-xs text-slate-500">Updated At</p>
                  <p className="font-medium text-slate-900">
                    {formatDateTime(detailQuery.data.updatedAt)}
                  </p>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setDetailId('')}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingEdit)}
        onOpenChange={(open) => !open && setPendingEdit(null)}
        title="Confirm Super Admin Update"
        description={`Are you sure you want to save changes to "${editQuery.data?.name}"?`}
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateMutation.isPending || resetPasswordMutation.isPending}
        onConfirm={confirmEdit}
      />

      <ConfirmDialog
        open={Boolean(togglingSA)}
        onOpenChange={(open) => !open && setTogglingSA(null)}
        title="Confirm Status Change"
        description={`Are you sure you want to ${
          togglingSA?.isActive ? 'deactivate' : 'activate'
        } "${togglingSA?.name}"?`}
        confirmLabel={togglingSA?.isActive ? 'Deactivate' : 'Activate'}
        variant="warning"
        isLoading={statusMutation.isPending}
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
