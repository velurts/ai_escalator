import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Edit, Eye, EyeOff, Plus, Power, Shield } from 'lucide-react';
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
  useAdmin,
  useAdmins,
  useCreateAdmin,
  useUpdateAdmin,
  useUpdateAdminOrganizations,
  useUpdateAdminStatus,
} from '@/modules/super-admin/queries/adminQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { getAdminErrorMessage } from '@/modules/super-admin/services/adminService';
import type { AdminAccount } from '@/modules/shared/types';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';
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

type CreateValues = z.infer<typeof createSchema>;
type EditValues = z.infer<typeof editSchema>;

export function AdminsTab() {
  const currentUser = useAppSelector((s) => s.auth.user);

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(false);
  const [createOrgIds, setCreateOrgIds] = useState<string[]>([]);
  const [createOrgError, setCreateOrgError] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [editingAdmin, setEditingAdmin] = useState<AdminAccount | null>(null);
  const [pendingEdit, setPendingEdit] = useState<EditValues | null>(null);

  const [orgModalAdminId, setOrgModalAdminId] = useState('');
  const [orgModalAdminName, setOrgModalAdminName] = useState('');
  const [initialOrgIds, setInitialOrgIds] = useState<string[]>([]);
  const [selectedOrgIds, setSelectedOrgIds] = useState<string[]>([]);
  const [confirmOrgReplaceOpen, setConfirmOrgReplaceOpen] = useState(false);

  const [detailId, setDetailId] = useState('');
  const [togglingAdmin, setTogglingAdmin] = useState<AdminAccount | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useAdmins({
    page,
    limit: 10,
    search: debouncedSearch,
    status: statusFilter === 'ALL' ? 'all' : statusFilter,
  });

  const { data: orgsData, isLoading: orgsLoading } = useOrganizations({
    page: 1,
    pageSize: 100,
    status: 'all',
  });
  const orgs = orgsData?.items ?? [];

  const detailQuery = useAdmin(detailId);
  const orgModalAdminQuery = useAdmin(orgModalAdminId);

  const createMutation = useCreateAdmin();
  const updateMutation = useUpdateAdmin();
  const updateOrgsMutation = useUpdateAdminOrganizations();
  const statusMutation = useUpdateAdminStatus();

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', username: '', password: '' },
  });

  const editForm = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', username: '' },
  });

  const openCreateModal = () => {
    createForm.reset({ name: '', username: '', password: '' });
    setCreateOrgIds([]);
    setCreateOrgError('');
    setShowPassword(false);
    setCreateOpen(true);
  };

  const openEditModal = (admin: AdminAccount) => {
    setEditingAdmin(admin);
    editForm.reset({ name: admin.name, username: admin.username });
  };

  const openManageOrgsModal = (admin: AdminAccount) => {
    const existingIds = admin.organizations.map((o) => o.id);
    setOrgModalAdminId(admin.id);
    setOrgModalAdminName(admin.name);
    setInitialOrgIds(existingIds);
    setSelectedOrgIds(existingIds);
  };

  const toggleCreateOrgId = (orgId: string, isActive: boolean) => {
    if (!isActive) return;
    setCreateOrgError('');
    setCreateOrgIds((prev) =>
      prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId]
    );
  };

  const toggleManageOrgId = (orgId: string, isOrgActive: boolean) => {
    const isAlreadyAssigned = initialOrgIds.includes(orgId);
    const isChecked = selectedOrgIds.includes(orgId);
    // Prevent newly assigning an inactive organization
    if (!isChecked && !isOrgActive && !isAlreadyAssigned) {
      toast.error('Inactive organizations cannot be newly assigned.');
      return;
    }
    setSelectedOrgIds((prev) =>
      prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId]
    );
  };

  const handleCreate = async (values: CreateValues) => {
    if (createOrgIds.length === 0) {
      setCreateOrgError('Please select at least one active organization.');
      return;
    }
    setCreateOrgError('');
    try {
      await createMutation.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
        orgIds: createOrgIds,
      });
      setCreateOpen(false);
      setSuccessInfo({
        title: 'Admin Created',
        message: `"${values.name.trim()}" has been created successfully.`,
      });
    } catch (err) {
      toast.error(getAdminErrorMessage(err, 'Unable to create Admin account.'));
    }
  };

  const handleEditSubmit = (values: EditValues) => {
    setPendingEdit(values);
  };

  const confirmEdit = async () => {
    if (!editingAdmin || !pendingEdit) return;
    const payload: { name?: string; username?: string } = {};
    if (pendingEdit.name.trim() !== editingAdmin.name) {
      payload.name = pendingEdit.name.trim();
    }
    if (pendingEdit.username.trim().toLowerCase() !== editingAdmin.username) {
      payload.username = pendingEdit.username.trim().toLowerCase();
    }
    if (!payload.name && !payload.username) {
      payload.name = pendingEdit.name.trim();
    }

    try {
      await updateMutation.mutateAsync({ id: editingAdmin.id, payload });
      const updatedName = pendingEdit.name.trim();
      setPendingEdit(null);
      setEditingAdmin(null);
      setSuccessInfo({
        title: 'Admin Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      setPendingEdit(null);
      toast.error(getAdminErrorMessage(err, 'Unable to update Admin account.'));
    }
  };

  const confirmReplaceOrganizations = async () => {
    if (!orgModalAdminId) return;
    try {
      await updateOrgsMutation.mutateAsync({
        id: orgModalAdminId,
        payload: { orgIds: selectedOrgIds },
      });
      const adminName = orgModalAdminName;
      setConfirmOrgReplaceOpen(false);
      setOrgModalAdminId('');
      setSuccessInfo({
        title: 'Organizations Updated',
        message: `Organization assignments for "${adminName}" have been updated.`,
      });
    } catch (err) {
      setConfirmOrgReplaceOpen(false);
      toast.error(getAdminErrorMessage(err, 'Unable to update organization assignments.'));
    }
  };

  const handleRequestToggleStatus = (admin: AdminAccount) => {
    if (currentUser?.id === admin.id && admin.isActive) {
      toast.error('You cannot deactivate your own account.');
      return;
    }
    setTogglingAdmin(admin);
  };

  const confirmToggleStatus = async () => {
    if (!togglingAdmin) return;
    const nextIsActive = !togglingAdmin.isActive;
    try {
      await statusMutation.mutateAsync({ id: togglingAdmin.id, isActive: nextIsActive });
      const name = togglingAdmin.name;
      setTogglingAdmin(null);
      setSuccessInfo({
        title: 'Status Updated',
        message: `"${name}" is now ${nextIsActive ? 'Active' : 'Inactive'}.`,
      });
    } catch (err) {
      setTogglingAdmin(null);
      toast.error(getAdminErrorMessage(err, 'Unable to update Admin status.'));
    }
  };

  const columns: ColumnDef<AdminAccount>[] = [
    {
      key: 'name',
      header: 'Admin',
      render: (a) => (
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#123B32]/10 text-[#123B32]">
            <Shield className="h-4 w-4" />
          </div>
          <div>
            <p className="font-semibold text-slate-900">{a.name}</p>
            <p className="text-xs text-slate-500">@{a.username}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Role',
      render: (a) => (
        <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
          {a.role}
        </span>
      ),
    },
    {
      key: 'organizations',
      header: 'Assigned Organizations',
      render: (a) =>
        a.organizations.length > 0 ? (
          <div className="flex flex-wrap gap-1 max-w-[260px]">
            {a.organizations.map((org) => (
              <span
                key={org.id}
                className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  org.isActive
                    ? 'bg-emerald-50 text-[#123B32] border border-emerald-200'
                    : 'bg-slate-100 text-slate-500 border border-slate-200'
                }`}
              >
                {org.name}
                {!org.isActive && ' (Inactive)'}
              </span>
            ))}
          </div>
        ) : (
          <span className="text-xs text-slate-400">No organizations assigned</span>
        ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'lastLoginAt',
      header: 'Last Login',
      render: (a) => (
        <span className="text-xs text-slate-500">
          {a.lastLoginAt ? formatDateTime(a.lastLoginAt) : 'Never'}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (a) => <span className="text-xs text-slate-500">{formatDate(a.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button
            variant="ghost"
            size="icon"
            title="View details"
            onClick={() => setDetailId(a.id)}
          >
            <Eye className="h-4 w-4" />
          </Button>
          <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditModal(a)}>
            <Edit className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title="Manage organizations"
            onClick={() => openManageOrgsModal(a)}
          >
            <Building2 className="h-4 w-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            title={a.isActive ? 'Deactivate' : 'Activate'}
            disabled={statusMutation.isPending}
            onClick={() => handleRequestToggleStatus(a)}
          >
            <Power className="h-4 w-4" />
          </Button>
        </div>
      ),
    },
  ];

  // Combine global orgs with any inactive orgs already assigned to the Admin being edited
  const orgModalExtraOrgs = (orgModalAdminQuery.data?.organizations ?? []).filter(
    (assigned) => !orgs.some((o) => o.id === assigned.id)
  );
  const manageOrgOptions = [
    ...orgs.map((o) => ({
      id: o.id,
      name: o.name,
      isActive: o.status === 'Active',
    })),
    ...orgModalExtraOrgs,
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
            placeholder="Search Admins by name or username..."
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
          Add Admin
        </Button>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(a) => a.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getAdminErrorMessage(error, 'Unable to load Admin accounts.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(a) => setDetailId(a.id)}
        emptyTitle={
          debouncedSearch ? 'No Admins match your search' : 'No Admin accounts found'
        }
      />

      {/* Create Admin Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Create Admin</DialogTitle>
          </DialogHeader>
          <form onSubmit={createForm.handleSubmit(handleCreate)} autoComplete="off" className="space-y-4">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="admin-create-name">Full Name</Label>
                <Input
                  id="admin-create-name"
                  placeholder="e.g. Regional Admin"
                  {...createForm.register('name')}
                />
                {createForm.formState.errors.name && (
                  <p className="text-xs text-red-600">{createForm.formState.errors.name.message}</p>
                )}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="admin-create-username">Username</Label>
                <Input
                  id="admin-create-username"
                  placeholder="e.g. admin1"
                  {...createForm.register('username')}
                />
                {createForm.formState.errors.username && (
                  <p className="text-xs text-red-600">
                    {createForm.formState.errors.username.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-create-password">Password</Label>
              <div className="relative">
                <Input
                  id="admin-create-password"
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
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>Assign Organizations (Active Only)</Label>
                <span className="text-xs text-slate-500">{createOrgIds.length} selected</span>
              </div>
              {orgsLoading ? (
                <LoadingSkeleton rows={2} />
              ) : (
                <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-2.5">
                  {orgs.length === 0 ? (
                    <p className="text-xs text-slate-500">No organizations available.</p>
                  ) : (
                    orgs.map((org) => {
                      const isActive = org.status === 'Active';
                      const checked = createOrgIds.includes(org.id);
                      return (
                        <label
                          key={org.id}
                          className={`flex items-center justify-between gap-2 text-xs ${
                            isActive ? 'cursor-pointer text-slate-800' : 'cursor-not-allowed text-slate-400'
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <input
                              type="checkbox"
                              checked={checked}
                              disabled={!isActive}
                              onChange={() => toggleCreateOrgId(org.id, isActive)}
                              className="rounded border-slate-300"
                            />
                            <span>{org.name}</span>
                          </span>
                          <StatusBadge status={org.status} />
                        </label>
                      );
                    })
                  )}
                </div>
              )}
              {createOrgError && <p className="text-xs text-red-600">{createOrgError}</p>}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createMutation.isPending}>
                {createMutation.isPending ? 'Creating...' : 'Create Admin'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Admin Modal */}
      <Dialog open={Boolean(editingAdmin)} onOpenChange={(open) => !open && setEditingAdmin(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Edit Admin</DialogTitle>
          </DialogHeader>
          <form onSubmit={editForm.handleSubmit(handleEditSubmit)} autoComplete="off" className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="admin-edit-name">Full Name</Label>
              <Input id="admin-edit-name" {...editForm.register('name')} />
              {editForm.formState.errors.name && (
                <p className="text-xs text-red-600">{editForm.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="admin-edit-username">Username</Label>
              <Input id="admin-edit-username" {...editForm.register('username')} />
              {editForm.formState.errors.username && (
                <p className="text-xs text-red-600">
                  {editForm.formState.errors.username.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setEditingAdmin(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={updateMutation.isPending}>
                {updateMutation.isPending ? 'Saving...' : 'Save Changes'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Manage Admin Organizations Modal */}
      <Dialog
        open={Boolean(orgModalAdminId)}
        onOpenChange={(open) => !open && setOrgModalAdminId('')}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Manage Organizations · {orgModalAdminName}</DialogTitle>
          </DialogHeader>
          {orgModalAdminQuery.isLoading || orgsLoading ? (
            <LoadingSkeleton rows={4} />
          ) : (
            <div className="space-y-3">
              <p className="text-xs text-slate-500">
                Select organizations assigned to this Admin. Existing inactive assignments can be
                kept or removed, while newly assigning inactive organizations is disabled.
              </p>
              <div className="max-h-60 space-y-2 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-3">
                {manageOrgOptions.length === 0 ? (
                  <p className="text-xs text-slate-500">No organizations available.</p>
                ) : (
                  manageOrgOptions.map((org) => {
                    const checked = selectedOrgIds.includes(org.id);
                    const isAlreadyAssigned = initialOrgIds.includes(org.id);
                    const disabled = !checked && !org.isActive && !isAlreadyAssigned;
                    return (
                      <label
                        key={org.id}
                        className={`flex items-center justify-between gap-2 text-xs ${
                          disabled ? 'cursor-not-allowed text-slate-400' : 'cursor-pointer text-slate-800'
                        }`}
                      >
                        <span className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={disabled}
                            onChange={() => toggleManageOrgId(org.id, org.isActive)}
                            className="rounded border-slate-300"
                          />
                          <span className="font-medium">{org.name}</span>
                        </span>
                        <StatusBadge status={org.isActive ? 'Active' : 'Inactive'} />
                      </label>
                    );
                  })
                )}
              </div>
              <p className="text-xs text-slate-500">{selectedOrgIds.length} organization(s) selected</p>
            </div>
          )}
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOrgModalAdminId('')}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={() => setConfirmOrgReplaceOpen(true)}
              disabled={updateOrgsMutation.isPending || orgModalAdminQuery.isLoading}
            >
              {updateOrgsMutation.isPending ? 'Saving...' : 'Save Assignments'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Details Modal */}
      <Dialog open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId('')}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Admin Details</DialogTitle>
          </DialogHeader>
          {detailQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : detailQuery.isError || !detailQuery.data ? (
            <ErrorState
              message={getAdminErrorMessage(detailQuery.error, 'Unable to load Admin details.')}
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

              <div className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Assigned Organizations ({detailQuery.data.organizations.length})
                </p>
                {detailQuery.data.organizations.length === 0 ? (
                  <p className="text-xs text-slate-500">No organizations assigned.</p>
                ) : (
                  <div className="space-y-1.5">
                    {detailQuery.data.organizations.map((org) => (
                      <div
                        key={org.id}
                        className="flex items-center justify-between rounded-lg border border-[#E2E8F0] px-3 py-2 text-xs"
                      >
                        <span className="font-medium text-slate-900">{org.name}</span>
                        <StatusBadge status={org.isActive ? 'Active' : 'Inactive'} />
                      </div>
                    ))}
                  </div>
                )}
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
        title="Confirm Admin Update"
        description={`Are you sure you want to save changes to "${editingAdmin?.name}"?`}
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateMutation.isPending}
        onConfirm={confirmEdit}
      />

      <ConfirmDialog
        open={confirmOrgReplaceOpen}
        onOpenChange={setConfirmOrgReplaceOpen}
        title="Confirm Organization Assignments"
        description={`Replace organization assignments for "${orgModalAdminName}" (${selectedOrgIds.length} selected)?`}
        confirmLabel="Save Assignments"
        variant="warning"
        isLoading={updateOrgsMutation.isPending}
        onConfirm={confirmReplaceOrganizations}
      />

      <ConfirmDialog
        open={Boolean(togglingAdmin)}
        onOpenChange={(open) => !open && setTogglingAdmin(null)}
        title="Confirm Status Change"
        description={`Are you sure you want to ${
          togglingAdmin?.isActive ? 'deactivate' : 'activate'
        } "${togglingAdmin?.name}"?`}
        confirmLabel={togglingAdmin?.isActive ? 'Deactivate' : 'Activate'}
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
