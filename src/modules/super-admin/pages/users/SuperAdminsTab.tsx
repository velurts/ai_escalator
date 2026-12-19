import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Edit, Eye, EyeOff, KeyRound, Plus, Power, Trash2 } from 'lucide-react';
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
import { NotificationSettingsFields } from '@/modules/shared/components/common/NotificationSettingsFields';
import {
  createNotificationDraft,
  validateNotificationDraft,
  type NotificationDraft,
} from '@/modules/shared/utils/notificationDraft';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import {
  useCreateSuperAdmin,
  useDeleteSuperAdmin,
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
  })
  .refine((data) => Boolean(data.name) || Boolean(data.username), {
    message: 'At least one field must be provided',
  });

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'Password must be between 6 and 64 characters')
      .max(64, 'Password must be between 6 and 64 characters'),
    confirmPassword: z.string().min(1, 'Please confirm the new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type CreateValues = z.infer<typeof createSchema>;
type EditValues = z.infer<typeof editSchema>;
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

export function SuperAdminsTab() {
  const currentUser = useAppSelector((s) => s.auth.user);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [createNotif, setCreateNotif] = useState<NotificationDraft>(() =>
    createNotificationDraft()
  );
  const [editingSAId, setEditingSAId] = useState<string>('');
  const [editNotifOverride, setEditNotifOverride] = useState<{
    saId: string;
    draft: NotificationDraft;
  } | null>(null);
  const [pendingEdit, setPendingEdit] = useState<{
    values: EditValues;
    notifPayload: {
      emails?: string[];
      mobile?: string | null;
      emailNotificationEnabled?: boolean;
      smsNotificationEnabled?: boolean;
    };
  } | null>(null);
  const [resetPasswordTarget, setResetPasswordTarget] = useState<SuperAdmin | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [togglingSA, setTogglingSA] = useState<SuperAdmin | null>(null);
  const [deletingSA, setDeletingSA] = useState<SuperAdmin | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useSuperAdmins({
    page,
    limit: 10,
    search: debouncedSearch,
    status: statusFilter === 'ALL' ? 'all' : statusFilter,
  });

  const editQuery = useSuperAdmin(editingSAId);
  const createMutation = useCreateSuperAdmin();
  const updateMutation = useUpdateSuperAdmin();
  const statusMutation = useUpdateSuperAdminStatus();
  const deleteMutation = useDeleteSuperAdmin();
  const resetPasswordMutation = useResetUserPassword();

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', username: '', password: '' },
  });

  const editForm = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', username: '' },
  });

  const resetPasswordForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (editingSAId && editQuery.data) {
      editForm.reset({
        name: editQuery.data.name,
        username: editQuery.data.username,
      });
    }
  }, [editingSAId, editQuery.data, editForm]);

  const editNotif: NotificationDraft =
    editNotifOverride && editNotifOverride.saId === editingSAId
      ? editNotifOverride.draft
      : createNotificationDraft(editQuery.data);

  const setEditNotif: React.Dispatch<React.SetStateAction<NotificationDraft>> = (updater) => {
    setEditNotifOverride((prev) => {
      const base =
        prev && prev.saId === editingSAId ? prev.draft : createNotificationDraft(editQuery.data);
      const next = typeof updater === 'function' ? updater(base) : updater;
      return { saId: editingSAId, draft: next };
    });
  };

  const openCreateModal = () => {
    createForm.reset({ name: '', username: '', password: '' });
    setCreateNotif(createNotificationDraft());
    setShowPassword(false);
    setCreateOpen(true);
  };

  const openEditModal = (sa: SuperAdmin) => {
    setPendingEdit(null);
    setEditNotifOverride(null);
    editForm.reset({ name: sa.name, username: sa.username });
    setEditingSAId(sa.id);
  };

  const openResetPasswordModal = (sa: SuperAdmin) => {
    if (currentUser?.id === sa.id) {
      toast.info('Use Change Password from your profile menu to update your own password.');
      return;
    }
    setShowResetPassword(false);
    resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
    setResetPasswordTarget(sa);
  };

  const handleCreate = async (values: CreateValues) => {
    const check = validateNotificationDraft(createNotif);
    if (!check.valid) {
      setCreateNotif((prev) => ({ ...prev, ...check.errors }));
      return;
    }

    try {
      await createMutation.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
        emails: createNotif.emails,
        mobile: check.cleanedMobile,
        emailNotificationEnabled: createNotif.emailNotificationEnabled,
        smsNotificationEnabled: createNotif.smsNotificationEnabled,
      });
      setCreateOpen(false);
      setSuccessInfo({
        title: 'Super Admin Created',
        message: `"${values.name.trim()}" has been created successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = normalized.message || '';
      const lower = msg.toLowerCase();
      if (normalized.status === 409) {
        createForm.setError('username', { message: 'Username already taken.' });
      } else if (lower.includes('email notification')) {
        setCreateNotif((prev) => ({ ...prev, emailSwitchError: msg }));
      } else if (lower.includes('email')) {
        setCreateNotif((prev) => ({ ...prev, emailError: msg }));
      } else if (lower.includes('sms notification')) {
        setCreateNotif((prev) => ({ ...prev, smsSwitchError: msg }));
      } else if (lower.includes('mobile')) {
        setCreateNotif((prev) => ({ ...prev, mobileError: msg }));
      }
      toast.error(getSuperAdminErrorMessage(err, 'Unable to create Super Admin account.'));
    }
  };

  const handleEditSubmit = (values: EditValues) => {
    const loadedSA = editQuery.data;
    if (!loadedSA) return;

    const check = validateNotificationDraft(editNotif);
    if (!check.valid) {
      setEditNotif((prev) => ({ ...prev, ...check.errors }));
      return;
    }

    const hasNameChange = values.name.trim() !== loadedSA.name;
    const hasUsernameChange = values.username.trim().toLowerCase() !== loadedSA.username;

    const notifPayload: {
      emails?: string[];
      mobile?: string | null;
      emailNotificationEnabled?: boolean;
      smsNotificationEnabled?: boolean;
    } = {};
    const origEmails = loadedSA.emails ?? [];
    if (
      editNotif.emails.length !== origEmails.length ||
      editNotif.emails.some((e, i) => e !== origEmails[i])
    ) {
      notifPayload.emails = editNotif.emails;
    }
    if ((check.cleanedMobile ?? null) !== (loadedSA.mobile ?? null)) {
      notifPayload.mobile = check.cleanedMobile;
    }
    if (editNotif.emailNotificationEnabled !== Boolean(loadedSA.emailNotificationEnabled)) {
      notifPayload.emailNotificationEnabled = editNotif.emailNotificationEnabled;
    }
    if (editNotif.smsNotificationEnabled !== Boolean(loadedSA.smsNotificationEnabled)) {
      notifPayload.smsNotificationEnabled = editNotif.smsNotificationEnabled;
    }

    if (!hasNameChange && !hasUsernameChange && Object.keys(notifPayload).length === 0) {
      toast.info('No changes to save.');
      return;
    }
    setPendingEdit({ values, notifPayload });
  };

  const confirmEdit = async () => {
    const loadedSA = editQuery.data;
    if (!loadedSA || !pendingEdit) return;
    const payload: {
      name?: string;
      username?: string;
      emails?: string[];
      mobile?: string | null;
      emailNotificationEnabled?: boolean;
      smsNotificationEnabled?: boolean;
    } = { ...pendingEdit.notifPayload };
    if (pendingEdit.values.name.trim() !== loadedSA.name) {
      payload.name = pendingEdit.values.name.trim();
    }
    if (pendingEdit.values.username.trim().toLowerCase() !== loadedSA.username) {
      payload.username = pendingEdit.values.username.trim().toLowerCase();
    }

    try {
      await updateMutation.mutateAsync({ id: loadedSA.id, payload });
      const updatedName = pendingEdit.values.name.trim();
      setPendingEdit(null);
      setEditNotifOverride(null);
      setEditingSAId('');
      setSuccessInfo({
        title: 'Super Admin Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = normalized.message || '';
      const lower = msg.toLowerCase();
      if (normalized.status === 409) {
        editForm.setError('username', { message: 'Username already taken.' });
      } else if (lower.includes('email notification')) {
        setEditNotif((prev) => ({ ...prev, emailSwitchError: msg }));
      } else if (lower.includes('email')) {
        setEditNotif((prev) => ({ ...prev, emailError: msg }));
      } else if (lower.includes('sms notification')) {
        setEditNotif((prev) => ({ ...prev, smsSwitchError: msg }));
      } else if (lower.includes('mobile')) {
        setEditNotif((prev) => ({ ...prev, mobileError: msg }));
      }
      setPendingEdit(null);
      toast.error(getSuperAdminErrorMessage(err, 'Unable to update Super Admin account.'));
    }
  };

  const handleResetPasswordSubmit = async (values: ResetPasswordValues) => {
    if (!resetPasswordTarget || resetPasswordMutation.isPending) return;
    try {
      const res = await resetPasswordMutation.mutateAsync({
        id: resetPasswordTarget.id,
        payload: { newPassword: values.newPassword },
      });
      const name = resetPasswordTarget.name;
      resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
      setResetPasswordTarget(null);
      setSuccessInfo({
        title: 'Password Reset',
        message: res?.message || `Password for "${name}" has been reset successfully.`,
      });
    } catch (err) {
      toast.error(getUserErrorMessage(err, 'Unable to reset Super Admin password.'));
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
      key: 'username',
      header: 'Username',
      render: (sa) => (
        <span className="font-semibold text-slate-900">{sa.username}</span>
      ),
    },
    {
      key: 'password',
      header: 'Password',
      render: (sa) => (
        <span className="font-mono text-[15px] text-slate-800">{sa.password || '—'}</span>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (sa) => (
        <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-0.5 text-[13px] font-medium text-[#123B32]">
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
        <span className="text-[14px] text-slate-600">
          {sa.lastLoginAt ? formatDateTime(sa.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (sa) => <span className="text-[14px] text-slate-600">{formatDate(sa.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (sa) => {
        const isSelf = currentUser?.id === sa.id;
        return (
          <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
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
            <Button
              variant="ghost"
              size="icon"
              className="text-red-600 hover:bg-red-50 hover:text-red-700 disabled:text-slate-300"
              title={isSelf ? 'Cannot delete your own account' : 'Delete super admin'}
              aria-label={`Delete ${sa.name}`}
              disabled={deleteMutation.isPending || isSelf}
              onClick={() => setDeletingSA(sa)}
            >
              <Trash2 className="h-4 w-4" />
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
        emptyTitle={
          debouncedSearch ? 'No Super Admins match your search' : 'No Super Admin accounts found'
        }
      />

      {/* Create Super Admin Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create Super Admin</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(handleCreate)} autoComplete="off" className="space-y-5">
            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="sa-create-name" required>Full Name</Label>
                <Input id="sa-create-name" placeholder="e.g. Second Super Admin" {...createForm.register('name')} />
              </div>
              {createForm.formState.errors.name && (
                <p className="text-[13px] font-medium text-red-600">{createForm.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="sa-create-username" required>Username</Label>
                <Input id="sa-create-username" placeholder="e.g. superadmin2" {...createForm.register('username')} />
              </div>
              {createForm.formState.errors.username && (
                <p className="text-[13px] font-medium text-red-600">
                  {createForm.formState.errors.username.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="sa-create-password" required>Password</Label>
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
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>
              {createForm.formState.errors.password && (
                <p className="text-[13px] font-medium text-red-600">
                  {createForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <NotificationSettingsFields
              idPrefix="sa-create-notif"
              helperText="Super admins receive CRITICAL alerts only."
              draft={createNotif}
              onChange={setCreateNotif}
            />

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
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} autoComplete="off" className="space-y-5">
              <div className="space-y-1">
                <div className="space-y-2">
                  <Label htmlFor="sa-edit-name">Full Name</Label>
                  <Input id="sa-edit-name" {...editForm.register('name')} />
                </div>
                {editForm.formState.errors.name && (
                  <p className="text-[13px] font-medium text-red-600">{editForm.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1">
                <div className="space-y-2">
                  <Label htmlFor="sa-edit-username">Username</Label>
                  <Input id="sa-edit-username" {...editForm.register('username')} />
                </div>
                {editForm.formState.errors.username && (
                  <p className="text-[13px] font-medium text-red-600">
                    {editForm.formState.errors.username.message}
                  </p>
                )}
              </div>

              <NotificationSettingsFields
                idPrefix="sa-edit-notif"
                helperText="Super admins receive CRITICAL alerts only."
                draft={editNotif}
                onChange={setEditNotif}
              />

              <DialogFooter className="sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentUser?.id === editQuery.data.id}
                  title={
                    currentUser?.id === editQuery.data.id
                      ? 'Use Change password from your profile menu'
                      : 'Reset password'
                  }
                  onClick={() => {
                    const target = editQuery.data;
                    if (!target) return;
                    setEditingSAId('');
                    openResetPasswordModal(target);
                  }}
                >
                  <KeyRound className="h-4 w-4" />
                  Reset Password
                </Button>
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                  <Button type="button" variant="outline" onClick={() => setEditingSAId('')}>
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateMutation.isPending}>
                    {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
                  </Button>
                </div>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(resetPasswordTarget)}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordTarget(null);
            resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Super Admin Password</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={resetPasswordForm.handleSubmit(handleResetPasswordSubmit)}
            autoComplete="off"
            className="space-y-5"
          >
            <p className="text-[15px] font-medium text-slate-900">
              {resetPasswordTarget?.name}{' '}
              <span className="font-normal text-slate-600">@{resetPasswordTarget?.username}</span>
            </p>
            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="sa-reset-password">New Password</Label>
                <div className="relative">
                  <Input
                    id="sa-reset-password"
                    type={showResetPassword ? 'text' : 'password'}
                    placeholder="6 to 64 characters"
                    className="pr-10"
                    {...resetPasswordForm.register('newPassword')}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={showResetPassword ? 'Hide password' : 'Show password'}
                  >
                    {showResetPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              {resetPasswordForm.formState.errors.newPassword && (
                <p className="text-[13px] font-medium text-red-600">
                  {resetPasswordForm.formState.errors.newPassword.message}
                </p>
              )}
            </div>
            <div className="space-y-1">
              <div className="space-y-2">
                <Label htmlFor="sa-reset-confirm-password">Confirm Password</Label>
                <Input
                  id="sa-reset-confirm-password"
                  type={showResetPassword ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  {...resetPasswordForm.register('confirmPassword')}
                />
              </div>
              {resetPasswordForm.formState.errors.confirmPassword && (
                <p className="text-[13px] font-medium text-red-600">
                  {resetPasswordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>
            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResetPasswordTarget(null);
                  resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={resetPasswordMutation.isPending}>
                {resetPasswordMutation.isPending ? 'Resetting...' : 'Reset Password'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingEdit)}
        onOpenChange={(open) => !open && setPendingEdit(null)}
        title="Confirm Super Admin Update"
        description={`Are you sure you want to save changes to "${editQuery.data?.name}"?`}
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateMutation.isPending}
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

      <ConfirmDialog
        open={Boolean(deletingSA)}
        onOpenChange={(open) => !open && setDeletingSA(null)}
        title="Delete Super Admin"
        description={`Permanently delete "${deletingSA?.name}" (@${deletingSA?.username})? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={deleteMutation.isPending}
        onConfirm={async () => {
          if (!deletingSA || deleteMutation.isPending) return;
          try {
            await deleteMutation.mutateAsync(deletingSA.id);
            const name = deletingSA.name;
            setDeletingSA(null);
            setSuccessInfo({
              title: 'Super Admin Deleted',
              message: `"${name}" has been deleted permanently.`,
            });
          } catch (err) {
            setDeletingSA(null);
            toast.error(getSuperAdminErrorMessage(err, 'Unable to delete Super Admin.'));
          }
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
