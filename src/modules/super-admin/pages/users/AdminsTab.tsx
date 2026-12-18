import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Building2,
  Edit,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MessageSquare,
  Plus,
  Power,
  X,
} from 'lucide-react';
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
import { Switch } from '@/modules/shared/components/ui/switch';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { useResetUserPassword } from '@/modules/shared/queries/userQueries';
import { getUserErrorMessage } from '@/modules/shared/services/userService';
import {
  useAdmin,
  useAdmins,
  useCreateAdmin,
  useUpdateAdmin,
  useUpdateAdminOrganizations,
  useUpdateAdminStatus,
} from '@/modules/super-admin/queries/adminQueries';
import { useOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import {
  getAdminErrorMessage,
  type UpdateAdminPayload,
} from '@/modules/super-admin/services/adminService';
import type { AdminAccount } from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';
import { useAppSelector } from '@/redux/hooks';

const USERNAME_REGEX = /^[a-z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\+?\d{10,15}$/;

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
      .refine((val) => val === '' || (val.length >= 6 && val.length <= 64), {
        message: 'Password must be between 6 and 64 characters',
      })
      .optional(),
  })
  .refine((data) => Boolean(data.name) || Boolean(data.username), {
    message: 'At least one field must be provided',
  });

const resetPasswordSchema = z.object({
  newPassword: z
    .string()
    .min(6, 'Password must be between 6 and 64 characters')
    .max(64, 'Password must be between 6 and 64 characters'),
});

type CreateValues = z.infer<typeof createSchema>;
type EditValues = z.infer<typeof editSchema>;
type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;

interface NotificationDraft {
  emails: string[];
  emailInput: string;
  emailError: string;
  mobile: string;
  mobileError: string;
  emailNotificationEnabled: boolean;
  smsNotificationEnabled: boolean;
  emailSwitchError: string;
  smsSwitchError: string;
}

const emptyNotificationDraft: NotificationDraft = {
  emails: [],
  emailInput: '',
  emailError: '',
  mobile: '',
  mobileError: '',
  emailNotificationEnabled: false,
  smsNotificationEnabled: false,
  emailSwitchError: '',
  smsSwitchError: '',
};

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
  const [createNotif, setCreateNotif] = useState<NotificationDraft>(emptyNotificationDraft);

  const [editingAdminId, setEditingAdminId] = useState('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editNotif, setEditNotif] = useState<NotificationDraft>(emptyNotificationDraft);
  const [pendingEdit, setPendingEdit] = useState<{
    id: string;
    name: string;
    payload: UpdateAdminPayload;
    newPassword?: string;
  } | null>(null);

  const [orgModalAdminId, setOrgModalAdminId] = useState('');
  const [orgModalAdminName, setOrgModalAdminName] = useState('');
  const [initialOrgIds, setInitialOrgIds] = useState<string[]>([]);
  const [selectedOrgIds, setSelectedOrgIds] = useState<string[]>([]);
  const [confirmOrgReplaceOpen, setConfirmOrgReplaceOpen] = useState(false);

  const [detailId, setDetailId] = useState('');
  const [togglingAdmin, setTogglingAdmin] = useState<AdminAccount | null>(null);
  const [resetPasswordAdmin, setResetPasswordAdmin] = useState<AdminAccount | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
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
  const editQuery = useAdmin(editingAdminId);
  const orgModalAdminQuery = useAdmin(orgModalAdminId);

  const createMutation = useCreateAdmin();
  const updateMutation = useUpdateAdmin();
  const updateOrgsMutation = useUpdateAdminOrganizations();
  const statusMutation = useUpdateAdminStatus();
  const resetPasswordMutation = useResetUserPassword();

  const createForm = useForm<CreateValues>({
    resolver: zodResolver(createSchema),
    defaultValues: { name: '', username: '', password: '' },
  });

  const editForm = useForm<EditValues>({
    resolver: zodResolver(editSchema),
    defaultValues: { name: '', username: '', newPassword: '' },
  });

  const resetPasswordForm = useForm<ResetPasswordValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { newPassword: '' },
  });

  useEffect(() => {
    if (editingAdminId && editQuery.data) {
      const admin = editQuery.data;
      editForm.reset({ name: admin.name, username: admin.username, newPassword: '' });
    }
  }, [editingAdminId, editQuery.data, editForm]);

  const addEmailToDraft = (
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
    draft: NotificationDraft
  ) => {
    const cleaned = draft.emailInput.trim().toLowerCase();
    if (!cleaned) return;
    if (cleaned.length > 254 || !EMAIL_REGEX.test(cleaned)) {
      setter((prev) => ({ ...prev, emailError: 'Enter a valid email address (max 254 chars).' }));
      return;
    }
    if (draft.emails.includes(cleaned)) {
      setter((prev) => ({ ...prev, emailError: 'This email is already added.' }));
      return;
    }
    if (draft.emails.length >= 5) {
      setter((prev) => ({ ...prev, emailError: 'A maximum of 5 emails is allowed.' }));
      return;
    }
    setter((prev) => ({
      ...prev,
      emails: [...prev.emails, cleaned],
      emailInput: '',
      emailError: '',
      emailSwitchError: '',
    }));
  };

  const removeEmailFromDraft = (
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
    email: string
  ) => {
    setter((prev) => ({
      ...prev,
      emails: prev.emails.filter((e) => e !== email),
      emailError: '',
      emailSwitchError: '',
    }));
  };

  const openCreateModal = () => {
    createForm.reset({ name: '', username: '', password: '' });
    setCreateOrgIds([]);
    setCreateOrgError('');
    setShowPassword(false);
    setCreateNotif(emptyNotificationDraft);
    setCreateOpen(true);
  };

  const openEditModal = (admin: AdminAccount) => {
    setPendingEdit(null);
    setShowEditPassword(false);
    editForm.reset({ name: admin.name, username: admin.username, newPassword: '' });
    setEditNotif({
      emails: admin.emails ?? [],
      emailInput: '',
      emailError: '',
      mobile: admin.mobile ?? '',
      mobileError: '',
      emailNotificationEnabled: Boolean(admin.emailNotificationEnabled),
      smsNotificationEnabled: Boolean(admin.smsNotificationEnabled),
      emailSwitchError: '',
      smsSwitchError: '',
    });
    setEditingAdminId(admin.id);
  };

  const openManageOrgsModal = (admin: AdminAccount) => {
    const existingIds = admin.organizations.map((o) => o.id);
    setOrgModalAdminId(admin.id);
    setOrgModalAdminName(admin.name);
    setInitialOrgIds(existingIds);
    setSelectedOrgIds(existingIds);
  };

  const openResetPasswordModal = (admin: AdminAccount) => {
    setShowResetPassword(false);
    resetPasswordForm.reset({ newPassword: '' });
    setResetPasswordAdmin(admin);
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
    if (!isChecked && !isOrgActive && !isAlreadyAssigned) {
      toast.error('Inactive organizations cannot be newly assigned.');
      return;
    }
    setSelectedOrgIds((prev) =>
      prev.includes(orgId) ? prev.filter((id) => id !== orgId) : [...prev, orgId]
    );
  };

  const validateNotificationDraft = (
    draft: NotificationDraft,
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>
  ): { valid: boolean; cleanedMobile: string | null } => {
    let valid = true;
    const strippedMobile = draft.mobile.replace(/[\s-]+/g, '').trim();
    if (strippedMobile && !MOBILE_REGEX.test(strippedMobile)) {
      setter((prev) => ({
        ...prev,
        mobileError: 'Mobile number must contain 10 to 15 digits with optional leading +.',
      }));
      valid = false;
    } else {
      setter((prev) => ({ ...prev, mobileError: '' }));
    }

    if (draft.emailNotificationEnabled && draft.emails.length === 0) {
      setter((prev) => ({
        ...prev,
        emailSwitchError: 'Add at least one email before enabling email notifications.',
      }));
      valid = false;
    }

    if (draft.smsNotificationEnabled && !strippedMobile) {
      setter((prev) => ({
        ...prev,
        smsSwitchError: 'Add a mobile number before enabling SMS notifications.',
      }));
      valid = false;
    }

    return { valid, cleanedMobile: strippedMobile || null };
  };

  const handleCreate = async (values: CreateValues) => {
    if (createOrgIds.length === 0) {
      setCreateOrgError('Please select at least one active organization.');
      return;
    }
    setCreateOrgError('');

    const { valid, cleanedMobile } = validateNotificationDraft(createNotif, setCreateNotif);
    if (!valid) return;

    try {
      await createMutation.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
        orgIds: createOrgIds,
        emails: createNotif.emails,
        mobile: cleanedMobile,
        emailNotificationEnabled: createNotif.emailNotificationEnabled,
        smsNotificationEnabled: createNotif.smsNotificationEnabled,
      });
      setCreateOpen(false);
      setSuccessInfo({
        title: 'Admin Created',
        message: `"${values.name.trim()}" has been created successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getAdminErrorMessage(err, 'Unable to create Admin account.');
      if (normalized.status === 409) {
        createForm.setError('username', { message: 'Username already taken.' });
      } else if (msg.toLowerCase().includes('email notification')) {
        setCreateNotif((prev) => ({ ...prev, emailSwitchError: msg }));
      } else if (msg.toLowerCase().includes('sms notification')) {
        setCreateNotif((prev) => ({ ...prev, smsSwitchError: msg }));
      } else if (msg.toLowerCase().includes('mobile')) {
        setCreateNotif((prev) => ({ ...prev, mobileError: msg }));
      } else if (msg.toLowerCase().includes('email')) {
        setCreateNotif((prev) => ({ ...prev, emailError: msg }));
      }
      toast.error(msg);
    }
  };

  const handleEditSubmit = (values: EditValues) => {
    const loaded = editQuery.data;
    if (!loaded) return;

    const { valid, cleanedMobile } = validateNotificationDraft(editNotif, setEditNotif);
    if (!valid) return;

    const payload: UpdateAdminPayload = {};
    if (values.name.trim() !== loaded.name) {
      payload.name = values.name.trim();
    }
    if (values.username.trim().toLowerCase() !== loaded.username) {
      payload.username = values.username.trim().toLowerCase();
    }
    if (JSON.stringify(editNotif.emails) !== JSON.stringify(loaded.emails ?? [])) {
      payload.emails = editNotif.emails;
    }
    if (cleanedMobile !== (loaded.mobile ?? null)) {
      payload.mobile = cleanedMobile;
    }
    if (editNotif.emailNotificationEnabled !== Boolean(loaded.emailNotificationEnabled)) {
      payload.emailNotificationEnabled = editNotif.emailNotificationEnabled;
    }
    if (editNotif.smsNotificationEnabled !== Boolean(loaded.smsNotificationEnabled)) {
      payload.smsNotificationEnabled = editNotif.smsNotificationEnabled;
    }

    const newPassword = values.newPassword ?? '';
    const hasPasswordChange = newPassword.length > 0 && currentUser?.id !== loaded.id;

    if (Object.keys(payload).length === 0 && !hasPasswordChange) {
      toast.info('No changes to save.');
      return;
    }

    setPendingEdit({
      id: loaded.id,
      name: values.name.trim(),
      payload,
      ...(hasPasswordChange ? { newPassword } : {}),
    });
  };

  const confirmEdit = async () => {
    if (!pendingEdit || updateMutation.isPending || resetPasswordMutation.isPending) return;
    const hasProfileChange = Object.keys(pendingEdit.payload).length > 0;
    try {
      if (hasProfileChange) {
        await updateMutation.mutateAsync({ id: pendingEdit.id, payload: pendingEdit.payload });
      }
      if (pendingEdit.newPassword) {
        await resetPasswordMutation.mutateAsync({
          id: pendingEdit.id,
          payload: { newPassword: pendingEdit.newPassword },
        });
      }
      const updatedName = pendingEdit.name;
      setPendingEdit(null);
      setEditingAdminId('');
      setSuccessInfo({
        title: 'Admin Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = hasProfileChange
        ? getAdminErrorMessage(err, 'Unable to update Admin account.')
        : getUserErrorMessage(err, 'Unable to update Admin password.');
      if (normalized.status === 409) {
        editForm.setError('username', { message: 'Username already taken.' });
      } else if (msg.toLowerCase().includes('email notification')) {
        setEditNotif((prev) => ({ ...prev, emailSwitchError: msg }));
      } else if (msg.toLowerCase().includes('sms notification')) {
        setEditNotif((prev) => ({ ...prev, smsSwitchError: msg }));
      } else if (msg.toLowerCase().includes('mobile')) {
        setEditNotif((prev) => ({ ...prev, mobileError: msg }));
      } else if (msg.toLowerCase().includes('email')) {
        setEditNotif((prev) => ({ ...prev, emailError: msg }));
      }
      setPendingEdit(null);
      toast.error(msg);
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

  const handleResetPasswordSubmit = async (values: ResetPasswordValues) => {
    if (!resetPasswordAdmin || resetPasswordMutation.isPending) return;
    try {
      const res = await resetPasswordMutation.mutateAsync({
        id: resetPasswordAdmin.id,
        payload: { newPassword: values.newPassword },
      });
      const name = resetPasswordAdmin.name;
      resetPasswordForm.reset({ newPassword: '' });
      setResetPasswordAdmin(null);
      setSuccessInfo({
        title: 'Password Reset',
        message: res?.message || `Password for "${name}" has been reset successfully.`,
      });
    } catch (err) {
      toast.error(getUserErrorMessage(err, 'Unable to reset Admin password.'));
    }
  };

  const columns: ColumnDef<AdminAccount>[] = [
    {
      key: 'name',
      header: 'Admin',
      render: (a) => (
        <div className="flex items-center gap-2.5">
          <div>
            <p className="font-semibold text-slate-900">{a.name}</p>
            <p className="text-xs text-slate-500">@{a.username}</p>
          </div>
        </div>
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
      key: 'notifications',
      header: 'Alerts',
      render: (a) => (
        <div className="flex items-center gap-2">
          <span
            title={
              a.emailNotificationEnabled
                ? `Email alerts enabled (${a.emails.length})`
                : 'Email alerts disabled'
            }
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              a.emailNotificationEnabled
                ? 'border-emerald-200 bg-emerald-50 text-[#123B32]'
                : 'border-slate-200 bg-slate-50 text-slate-300'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
          </span>
          <span
            title={
              a.smsNotificationEnabled
                ? `SMS alerts enabled (${a.mobile ?? ''})`
                : 'SMS alerts disabled'
            }
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              a.smsNotificationEnabled
                ? 'border-emerald-200 bg-emerald-50 text-[#123B32]'
                : 'border-slate-200 bg-slate-50 text-slate-300'
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </span>
        </div>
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
      render: (a) => {
        const isSelf = currentUser?.id === a.id;
        return (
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
              title="Reset password"
              onClick={() => openResetPasswordModal(a)}
            >
              <KeyRound className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={
                isSelf
                  ? 'Cannot deactivate your own account'
                  : a.isActive
                  ? 'Deactivate'
                  : 'Activate'
              }
              disabled={statusMutation.isPending || isSelf}
              onClick={() => handleRequestToggleStatus(a)}
            >
              <Power className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const renderNotificationsSection = (
    draft: NotificationDraft,
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
    idPrefix: string
  ) => (
    <div className="space-y-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
      <p className="text-xs font-semibold text-slate-700">Notification Settings</p>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-email-input`} className="text-xs">
          Emails (up to 5)
        </Label>
        <div className="flex gap-2">
          <Input
            id={`${idPrefix}-email-input`}
            type="email"
            placeholder="admin@example.com"
            value={draft.emailInput}
            onChange={(e) =>
              setter((prev) => ({ ...prev, emailInput: e.target.value, emailError: '' }))
            }
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                addEmailToDraft(setter, draft);
              }
            }}
          />
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => addEmailToDraft(setter, draft)}
            disabled={draft.emails.length >= 5}
          >
            Add
          </Button>
        </div>
        {draft.emailError && <p className="text-xs text-red-600">{draft.emailError}</p>}
        {draft.emails.length > 0 && (
          <div className="flex flex-wrap gap-1.5 pt-1">
            {draft.emails.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-white px-2.5 py-0.5 text-xs text-slate-700"
              >
                {email}
                <button
                  type="button"
                  onClick={() => removeEmailFromDraft(setter, email)}
                  className="text-slate-400 hover:text-red-600"
                  aria-label={`Remove ${email}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor={`${idPrefix}-mobile`} className="text-xs">
          Mobile Number (optional, 10–15 digits)
        </Label>
        <Input
          id={`${idPrefix}-mobile`}
          placeholder="e.g. +919876543210"
          value={draft.mobile}
          onChange={(e) =>
            setter((prev) => ({
              ...prev,
              mobile: e.target.value,
              mobileError: '',
              smsSwitchError: '',
            }))
          }
        />
        {draft.mobileError && <p className="text-xs text-red-600">{draft.mobileError}</p>}
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 pt-1">
        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 py-2">
            <span className="text-xs font-medium text-slate-700">Email alerts</span>
            <Switch
              checked={draft.emailNotificationEnabled}
              disabled={!draft.emailNotificationEnabled && draft.emails.length === 0}
              onCheckedChange={(checked) =>
                setter((prev) => ({
                  ...prev,
                  emailNotificationEnabled: checked,
                  emailSwitchError: '',
                }))
              }
            />
          </div>
          {draft.emailSwitchError && (
            <p className="text-[11px] text-red-600">{draft.emailSwitchError}</p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-white px-2.5 py-2">
            <span className="text-xs font-medium text-slate-700">SMS alerts</span>
            <Switch
              checked={draft.smsNotificationEnabled}
              disabled={!draft.smsNotificationEnabled && !draft.mobile.trim()}
              onCheckedChange={(checked) =>
                setter((prev) => ({
                  ...prev,
                  smsNotificationEnabled: checked,
                  smsSwitchError: '',
                }))
              }
            />
          </div>
          {draft.smsSwitchError && (
            <p className="text-[11px] text-red-600">{draft.smsSwitchError}</p>
          )}
        </div>
      </div>
    </div>
  );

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
        emptyTitle={debouncedSearch ? 'No Admins match your search' : 'No Admin accounts found'}
      />

      {/* Create Admin Modal */}
      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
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
                <div className="max-h-36 space-y-1.5 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-2.5">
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
                            isActive
                              ? 'cursor-pointer text-slate-800'
                              : 'cursor-not-allowed text-slate-400'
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

            {renderNotificationsSection(createNotif, setCreateNotif, 'admin-create')}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending || createOrgIds.length === 0}
              >
                {createMutation.isPending ? 'Creating...' : 'Create Admin'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Edit Admin Modal */}
      <Dialog
        open={Boolean(editingAdminId)}
        onOpenChange={(open) => {
          if (!open) {
            setEditingAdminId('');
            setPendingEdit(null);
          }
        }}
      >
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit Admin</DialogTitle>
          </DialogHeader>
          {editQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : editQuery.isError || !editQuery.data ? (
            <ErrorState
              message={getAdminErrorMessage(editQuery.error, 'Unable to load Admin details.')}
              onRetry={() => void editQuery.refetch()}
            />
          ) : (
            <form onSubmit={editForm.handleSubmit(handleEditSubmit)} autoComplete="off" className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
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
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-edit-password">New Password (optional)</Label>
                <div className="relative">
                  <Input
                    id="admin-edit-password"
                    type={showEditPassword ? 'text' : 'password'}
                    disabled={currentUser?.id === editQuery.data.id}
                    placeholder={
                      currentUser?.id === editQuery.data.id
                        ? 'Use Change password from user menu'
                        : 'Leave blank to keep current password'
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
              </div>

              {renderNotificationsSection(editNotif, setEditNotif, 'admin-edit')}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingAdminId('')}>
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
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-1.5">
                Removing an organization removes this admin&apos;s access to its users.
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
                          disabled
                            ? 'cursor-not-allowed text-slate-400'
                            : 'cursor-pointer text-slate-800'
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

      {/* Reset Admin Password Modal */}
      <Dialog
        open={Boolean(resetPasswordAdmin)}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordAdmin(null);
            resetPasswordForm.reset({ newPassword: '' });
          }
        }}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Reset Admin Password</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={resetPasswordForm.handleSubmit(handleResetPasswordSubmit)}
            autoComplete="off"
            className="space-y-4"
          >
            <p className="text-xs text-slate-600">
              Set a new password for{' '}
              <span className="font-semibold text-slate-900">{resetPasswordAdmin?.name}</span> (@
              {resetPasswordAdmin?.username}).
            </p>
            <div className="space-y-1.5">
              <Label htmlFor="admin-reset-password">New Password</Label>
              <div className="relative">
                <Input
                  id="admin-reset-password"
                  type={showResetPassword ? 'text' : 'password'}
                  placeholder="6 to 64 characters"
                  className="pr-10"
                  {...resetPasswordForm.register('newPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowResetPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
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
                  setResetPasswordAdmin(null);
                  resetPasswordForm.reset({ newPassword: '' });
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

      {/* Admin Details Modal */}
      <Dialog open={Boolean(detailId)} onOpenChange={(open) => !open && setDetailId('')}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
                  Notifications
                </p>
                <div className="rounded-lg border border-[#E2E8F0] p-3 text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500">Email Alerts</span>
                    <StatusBadge
                      status={detailQuery.data.emailNotificationEnabled ? 'Active' : 'Inactive'}
                    />
                  </div>
                  <p className="text-slate-700">
                    <span className="text-slate-500">Emails:</span>{' '}
                    {detailQuery.data.emails.length > 0
                      ? detailQuery.data.emails.join(', ')
                      : 'None'}
                  </p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-slate-500">SMS Alerts</span>
                    <StatusBadge
                      status={detailQuery.data.smsNotificationEnabled ? 'Active' : 'Inactive'}
                    />
                  </div>
                  <p className="text-slate-700">
                    <span className="text-slate-500">Mobile:</span>{' '}
                    {detailQuery.data.mobile || 'None'}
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
        description={`Are you sure you want to save changes to "${pendingEdit?.name}"?`}
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateMutation.isPending}
        onConfirm={confirmEdit}
      />

      <ConfirmDialog
        open={confirmOrgReplaceOpen}
        onOpenChange={setConfirmOrgReplaceOpen}
        title="Confirm Organization Assignments"
        description={`Replace organization assignments for "${orgModalAdminName}" (${selectedOrgIds.length} selected)? Removing an organization removes this admin's access to its users.`}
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
