import { useEffect, useMemo, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import {
  Edit,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MessageSquare,
  Plus,
  Power,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useForm, useWatch } from 'react-hook-form';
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
import { Switch } from '@/modules/shared/components/ui/switch';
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
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import {
  useOrganization,
  useOrganizations,
} from '@/modules/super-admin/queries/organizationQueries';
import {
  useCreateUser,
  useResetUserPassword,
  useUpdateUser,
  useUpdateUserAccess,
  useUpdateUserStatus,
  useUser,
  useUserAccess,
  useUsers,
} from '@/modules/shared/queries/userQueries';
import { getUserErrorMessage } from '@/modules/shared/services/userService';
import { useAppSelector } from '@/redux/hooks';
import type { UpdateUserPayload, User, UserAccessType } from '@/modules/shared/types';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { formatDate, formatDateTime } from '@/modules/shared/utils/formatters';

const USERNAME_REGEX = /^[a-z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\+?\d{10,15}$/;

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
});

const editUserSchema = z.object({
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
});

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, 'New password must be between 6 and 64 characters')
      .max(64, 'New password must be between 6 and 64 characters'),
    confirmPassword: z.string().min(1, 'Please confirm the new password'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type CreateUserFormValues = z.infer<typeof createUserSchema>;
type EditUserFormValues = z.infer<typeof editUserSchema>;
type ResetPasswordFormValues = z.infer<typeof resetPasswordSchema>;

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

export function UsersPage({
  panelMode = 'super-admin',
  defaultOpenAdd = false,
}: {
  panelMode?: 'super-admin' | 'admin';
  defaultOpenAdd?: boolean;
}) {
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdminPanel = panelMode === 'super-admin';

  const [userTab, setUserTab] = useState<'super-admins' | 'admins' | 'org-users'>(
    isSuperAdminPanel ? 'super-admins' : 'org-users'
  );
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [orgFilter, setOrgFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(defaultOpenAdd);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createNotif, setCreateNotif] = useState<NotificationDraft>(emptyNotificationDraft);
  const [createAccessType, setCreateAccessType] = useState<UserAccessType>('ALL');
  const [createPlaceIds, setCreatePlaceIds] = useState<string[]>([]);
  const [createDeviceIds, setCreateDeviceIds] = useState<string[]>([]);

  const [editingUserId, setEditingUserId] = useState<string>('');
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [editNotif, setEditNotif] = useState<NotificationDraft>(emptyNotificationDraft);
  const [pendingEdit, setPendingEdit] = useState<{
    id: string;
    name: string;
    payload: UpdateUserPayload;
    newPassword?: string;
  } | null>(null);

  const [accessUser, setAccessUser] = useState<User | null>(null);
  const [accessFromCreate, setAccessFromCreate] = useState(false);
  const [accessTypeOverride, setAccessTypeOverride] = useState<UserAccessType | null>(null);
  const [placeIdsOverride, setPlaceIdsOverride] = useState<string[] | null>(null);
  const [deviceIdsOverride, setDeviceIdsOverride] = useState<string[] | null>(null);
  const [accessError, setAccessError] = useState('');

  const [detailUserId, setDetailUserId] = useState<string>('');
  const [togglingUser, setTogglingUser] = useState<User | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showConfirmResetPassword, setShowConfirmResetPassword] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  // Backend scopes GET /api/organizations to assigned orgs for ADMIN
  const { data: orgsData } = useOrganizations({ page: 1, pageSize: 100, status: 'all' });
  const orgs = orgsData?.items ?? [];
  const activeOrgs = orgs.filter((o) => o.status === 'Active');

  const { data, isLoading, isError, error, refetch } = useUsers({
    page,
    limit: 10,
    search: debouncedSearch,
    orgId: orgFilter === 'ALL' ? undefined : orgFilter,
    status: statusFilter === 'ALL' ? 'all' : statusFilter.toLowerCase(),
  });

  const detailUserQuery = useUser(detailUserId);
  const editingUserQuery = useUser(editingUserId);

  const accessUserId = accessUser?.id ?? '';
  const accessOrgId = accessUser?.orgId ?? accessUser?.organizationId ?? '';
  const userAccessQuery = useUserAccess(accessUserId);
  const accessOrgQuery = useOrganization(accessOrgId);
  const accessCamerasQuery = useCameras({
    organizationId: accessOrgId || undefined,
    pageSize: 500,
  });

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const updateUserStatus = useUpdateUserStatus();
  const resetUserPassword = useResetUserPassword();
  const updateUserAccess = useUpdateUserAccess();

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: '',
      username: '',
      password: '',
      orgId: activeOrgs[0]?.id ?? '',
    },
  });

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: '',
      username: '',
      newPassword: '',
    },
  });

  const resetPasswordForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  useEffect(() => {
    if (editingUserId && editingUserQuery.data) {
      const u = editingUserQuery.data;
      editForm.reset({
        name: u.name ?? u.fullName,
        username: u.username,
        newPassword: '',
      });
    }
  }, [editingUserId, editingUserQuery.data, editForm]);

  const watchedCreateOrgId = useWatch({ control: createForm.control, name: 'orgId' });
  const createOrgQuery = useOrganization(createOpen && watchedCreateOrgId ? watchedCreateOrgId : '');
  const createCamerasQuery = useCameras({
    organizationId: createOpen && watchedCreateOrgId ? watchedCreateOrgId : undefined,
    pageSize: 500,
  });

  const createActivePlaces = useMemo(
    () => (createOrgQuery.data?.places ?? []).filter((p) => p.isActive),
    [createOrgQuery.data?.places]
  );

  const createAssignedDevices = useMemo(
    () =>
      (createCamerasQuery.data?.items ?? []).filter(
        (c) => Boolean(c.siteId) && c.isActive
      ),
    [createCamerasQuery.data?.items]
  );

  const accessTypeDraft: UserAccessType =
    accessTypeOverride ?? userAccessQuery.data?.accessType ?? accessUser?.accessType ?? 'SELECTED';
  const selectedPlaceIds =
    placeIdsOverride ?? userAccessQuery.data?.places.map((p) => p.id) ?? [];
  const selectedDeviceIds =
    deviceIdsOverride ?? userAccessQuery.data?.devices.map((d) => d.id) ?? [];

  const activeOrgPlaces = useMemo(
    () => (accessOrgQuery.data?.places ?? []).filter((p) => p.isActive),
    [accessOrgQuery.data?.places]
  );

  const assignedOrgDevices = useMemo(
    () =>
      (accessCamerasQuery.data?.items ?? []).filter(
        (c) => Boolean(c.siteId) && c.isActive
      ),
    [accessCamerasQuery.data?.items]
  );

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

  const openCreateModal = () => {
    setShowCreatePassword(false);
    setCreateNotif(emptyNotificationDraft);
    setCreateAccessType('ALL');
    setCreatePlaceIds([]);
    setCreateDeviceIds([]);
    createForm.reset({
      name: '',
      username: '',
      password: '',
      orgId: activeOrgs[0]?.id ?? '',
    });
    setCreateOpen(true);
  };

  const openEditModal = (u: User) => {
    setPendingEdit(null);
    setShowEditPassword(false);
    editForm.reset({
      name: u.name ?? u.fullName,
      username: u.username,
      newPassword: '',
    });
    setEditNotif({
      emails: u.emails ?? [],
      emailInput: '',
      emailError: '',
      mobile: u.mobile ?? '',
      mobileError: '',
      emailNotificationEnabled: Boolean(u.emailNotificationEnabled),
      smsNotificationEnabled: Boolean(u.smsNotificationEnabled),
      emailSwitchError: '',
      smsSwitchError: '',
    });
    setEditingUserId(u.id);
  };

  const openManageAccessModal = (u: User, fromCreate = false) => {
    setAccessError('');
    setAccessFromCreate(fromCreate);
    setAccessTypeOverride(null);
    setPlaceIdsOverride(null);
    setDeviceIdsOverride(null);
    setAccessUser(u);
  };

  const openResetPasswordModal = (u: User) => {
    if (currentUser?.id === u.id) return;
    setShowResetPassword(false);
    setShowConfirmResetPassword(false);
    resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
    setResetPasswordUser(u);
  };

  const onCreateSubmit = async (values: CreateUserFormValues) => {
    if (createUser.isPending) return;
    if (!values.orgId) {
      toast.error('Please select a valid organization.');
      return;
    }

    const { valid, cleanedMobile } = validateNotificationDraft(createNotif, setCreateNotif);
    if (!valid) return;

    try {
      const created = await createUser.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
        orgId: values.orgId,
        emails: createNotif.emails,
        mobile: cleanedMobile,
        emailNotificationEnabled: createNotif.emailNotificationEnabled,
        smsNotificationEnabled: createNotif.smsNotificationEnabled,
      });
      await updateUserAccess.mutateAsync({
        id: created.id,
        payload:
          createAccessType === 'ALL'
            ? { accessType: 'ALL' }
            : {
                accessType: 'SELECTED',
                placeIds: createPlaceIds,
                deviceIds: createDeviceIds,
              },
      });
      setCreateOpen(false);
      createForm.reset();
      const isEmptySelected =
        createAccessType === 'SELECTED' &&
        createPlaceIds.length === 0 &&
        createDeviceIds.length === 0;
      setSuccessInfo({
        title: 'User Created',
        message: isEmptySelected
          ? `"${created.name ?? created.fullName}" created. Warning: Selected access has no sites or devices checked, so this user will see nothing.`
          : `"${created.name ?? created.fullName}" has been created with ${
              createAccessType === 'ALL'
                ? 'All sites and devices'
                : `${createPlaceIds.length} site(s) and ${createDeviceIds.length} device(s)`
            } access.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getUserErrorMessage(err, 'Unable to create user.');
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

  const onEditSubmit = (values: EditUserFormValues) => {
    const loaded = editingUserQuery.data;
    if (!loaded) return;

    const { valid, cleanedMobile } = validateNotificationDraft(editNotif, setEditNotif);
    if (!valid) return;

    const payload: UpdateUserPayload = {};
    const trimmedName = values.name.trim();
    const normalizedUsername = values.username.trim().toLowerCase();

    if (trimmedName !== (loaded.name ?? loaded.fullName)) {
      payload.name = trimmedName;
    }
    if (normalizedUsername !== loaded.username) {
      payload.username = normalizedUsername;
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
      name: trimmedName,
      payload,
      ...(hasPasswordChange ? { newPassword } : {}),
    });
  };

  const confirmEdit = async () => {
    if (!pendingEdit || updateUser.isPending || resetUserPassword.isPending) return;
    const hasProfileChange = Object.keys(pendingEdit.payload).length > 0;
    try {
      if (hasProfileChange) {
        await updateUser.mutateAsync({
          id: pendingEdit.id,
          payload: pendingEdit.payload,
        });
      }
      if (pendingEdit.newPassword) {
        await resetUserPassword.mutateAsync({
          id: pendingEdit.id,
          payload: { newPassword: pendingEdit.newPassword },
        });
      }
      const updatedName = pendingEdit.name;
      setPendingEdit(null);
      setEditingUserId('');
      setSuccessInfo({
        title: 'User Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = hasProfileChange
        ? getUserErrorMessage(err, 'Unable to update user.')
        : getUserErrorMessage(err, 'Unable to update user password.');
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
      resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
      setResetPasswordUser(null);
      setSuccessInfo({
        title: 'Password Reset',
        message: `${
          result?.message || `Password for "${userName}" has been reset successfully.`
        } Share the new password securely with the user; they can change it later from their user menu.`,
      });
    } catch (err) {
      toast.error(getUserErrorMessage(err, 'Unable to reset user password.'));
    }
  };

  const togglePlaceSelection = (placeId: string) => {
    setAccessError('');
    setPlaceIdsOverride((prev) => {
      const base = prev ?? userAccessQuery.data?.places.map((p) => p.id) ?? [];
      return base.includes(placeId) ? base.filter((id) => id !== placeId) : [...base, placeId];
    });
  };

  const toggleDeviceSelection = (deviceId: string) => {
    setAccessError('');
    setDeviceIdsOverride((prev) => {
      const base = prev ?? userAccessQuery.data?.devices.map((d) => d.id) ?? [];
      return base.includes(deviceId) ? base.filter((id) => id !== deviceId) : [...base, deviceId];
    });
  };

  const handleSaveAccess = async () => {
    if (!accessUser || updateUserAccess.isPending) return;
    setAccessError('');

    const placeIds = accessTypeDraft === 'SELECTED' ? selectedPlaceIds : [];
    const deviceIds = accessTypeDraft === 'SELECTED' ? selectedDeviceIds : [];

    try {
      await updateUserAccess.mutateAsync({
        id: accessUser.id,
        payload: {
          accessType: accessTypeDraft,
          placeIds,
          deviceIds,
        },
      });
      const userName = accessUser.name ?? accessUser.fullName;
      const isEmptySelected =
        accessTypeDraft === 'SELECTED' && placeIds.length === 0 && deviceIds.length === 0;
      setAccessUser(null);
      setSuccessInfo({
        title: 'Access Updated',
        message: isEmptySelected
          ? `Access saved for "${userName}". Warning: This user will see nothing.`
          : `Access configuration for "${userName}" has been saved.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getUserErrorMessage(err, 'Unable to update user access.');
      setAccessError(msg);
      toast.error(msg);
      if (normalized.status === 400) {
        void Promise.all([
          userAccessQuery.refetch(),
          accessOrgQuery.refetch(),
          accessCamerasQuery.refetch(),
        ]);
      }
    }
  };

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
            placeholder="operator@example.com"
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
          placeholder="e.g. +919876543211"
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

  const columns: ColumnDef<User>[] = [
    {
      key: 'name',
      header: 'User',
      render: (u) => (
        <div className="flex items-center gap-2.5">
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
      key: 'accessType',
      header: 'Access',
      render: (u) => (
        <span
          className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
            u.accessType === 'ALL'
              ? 'bg-emerald-50 text-[#123B32] border border-emerald-200'
              : 'bg-slate-100 text-slate-700 border border-slate-200'
          }`}
        >
          {u.accessType === 'ALL' ? 'All' : 'Selected'}
        </span>
      ),
    },
    {
      key: 'alerts',
      header: 'Alerts',
      render: (u) => (
        <div className="flex items-center gap-2">
          <span
            title={
              u.emailNotificationEnabled
                ? `Email alerts enabled (${(u.emails ?? []).length})`
                : 'Email alerts disabled'
            }
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              u.emailNotificationEnabled
                ? 'border-emerald-200 bg-emerald-50 text-[#123B32]'
                : 'border-slate-200 bg-slate-50 text-slate-300'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
          </span>
          <span
            title={
              u.smsNotificationEnabled
                ? `SMS alerts enabled (${u.mobile ?? ''})`
                : 'SMS alerts disabled'
            }
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              u.smsNotificationEnabled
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
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        return (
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
              title="Manage access"
              onClick={() => openManageAccessModal(u, false)}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={isSelf ? 'Use Change password from user menu' : 'Reset password'}
              disabled={isSelf}
              onClick={() => openResetPasswordModal(u)}
            >
              <KeyRound className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={
                isSelf
                  ? 'Cannot deactivate your own account'
                  : u.isActive
                  ? 'Deactivate'
                  : 'Activate'
              }
              disabled={updateUserStatus.isPending || isSelf}
              onClick={() => setTogglingUser(u)}
            >
              <Power className="h-4 w-4" />
            </Button>
          </div>
        );
      },
    },
  ];

  const renderOrgUsersSection = () => (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search users by name or username..."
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
              { label: 'Active', value: 'active' },
              { label: 'Inactive', value: 'inactive' },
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
        errorMessage={getUserErrorMessage(error, 'Unable to load users.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(u) => setDetailUserId(u.id)}
        emptyTitle={debouncedSearch ? 'No users match your search' : 'No user accounts found'}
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
            : 'Create and manage monitoring users and their access within your assigned organizations.'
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
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Add User</DialogTitle>
          </DialogHeader>
          <form
            onSubmit={createForm.handleSubmit(onCreateSubmit)}
            autoComplete="off"
            className="space-y-3.5"
          >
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
                  placeholder="6 to 64 characters"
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

            <div className="space-y-1.5">
              <Label>Organization</Label>
              <Select
                options={[
                  { label: 'Select organization', value: '' },
                  ...activeOrgs.map((o) => ({ label: o.name, value: o.id })),
                ]}
                {...createForm.register('orgId', {
                  onChange: () => {
                    setCreatePlaceIds([]);
                    setCreateDeviceIds([]);
                  },
                })}
              />
              {createForm.formState.errors.orgId && (
                <p className="text-xs text-red-600">
                  {createForm.formState.errors.orgId.message}
                </p>
              )}
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-[6px] px-2.5 py-1">
                Organization cannot be changed after the user is created.
              </p>
            </div>

            {/* Site & Device Access Scope */}
            <div className="space-y-2.5 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3">
              <p className="text-xs font-semibold text-slate-700">Site &amp; Device Access</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <label
                  className={`flex items-start gap-2 rounded-[8px] border p-2.5 cursor-pointer transition ${
                    createAccessType === 'ALL'
                      ? 'border-[#123B32] bg-emerald-50/70'
                      : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="create-user-access-type"
                    checked={createAccessType === 'ALL'}
                    onChange={() => setCreateAccessType('ALL')}
                    className="mt-0.5 accent-[#123B32]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">All sites &amp; devices</p>
                    <p className="text-[11px] text-slate-500">
                      View all active sites and devices in this organization.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2 rounded-[8px] border p-2.5 cursor-pointer transition ${
                    createAccessType === 'SELECTED'
                      ? 'border-[#123B32] bg-emerald-50/70'
                      : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="create-user-access-type"
                    checked={createAccessType === 'SELECTED'}
                    onChange={() => setCreateAccessType('SELECTED')}
                    className="mt-0.5 accent-[#123B32]"
                  />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">
                      Specific sites &amp; devices
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Choose specific sites or individual cameras/devices.
                    </p>
                  </div>
                </label>
              </div>

              {createAccessType === 'SELECTED' && (
                <div className="space-y-2.5 pt-1">
                  {!watchedCreateOrgId ? (
                    <p className="text-xs text-slate-400">
                      Select an organization above to choose sites and devices.
                    </p>
                  ) : createOrgQuery.isLoading ? (
                    <LoadingSkeleton rows={2} />
                  ) : (
                    <>
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <Label className="text-[11px] font-semibold text-slate-600">
                            Sites / Locations
                          </Label>
                          <span className="text-[11px] text-slate-500">
                            {createPlaceIds.length} selected
                          </span>
                        </div>
                        {createActivePlaces.length === 0 ? (
                          <p className="rounded-[8px] border border-dashed border-[#E2E8F0] bg-white px-3 py-2 text-xs text-slate-400">
                            No active sites in this organization.
                          </p>
                        ) : (
                          <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-[8px] border border-[#E2E8F0] bg-white p-2">
                            {createActivePlaces.map((place) => {
                              const checked = createPlaceIds.includes(place.id);
                              return (
                                <label
                                  key={place.id}
                                  className="flex items-center justify-between gap-2 text-xs cursor-pointer text-slate-800"
                                >
                                  <span className="flex items-center gap-2">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() =>
                                        setCreatePlaceIds((prev) =>
                                          prev.includes(place.id)
                                            ? prev.filter((id) => id !== place.id)
                                            : [...prev, place.id]
                                        )
                                      }
                                      className="rounded border-slate-300"
                                    />
                                    <span className="font-medium">{place.name}</span>
                                  </span>
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                    {place.type}
                                  </span>
                                </label>
                              );
                            })}
                          </div>
                        )}
                      </div>

                      {createAssignedDevices.length > 0 && (
                        <div className="space-y-1">
                          <div className="flex items-center justify-between">
                            <Label className="text-[11px] font-semibold text-slate-600">
                              Specific Devices (optional)
                            </Label>
                            <span className="text-[11px] text-slate-500">
                              {createDeviceIds.length} selected
                            </span>
                          </div>
                          <div className="max-h-32 space-y-1.5 overflow-y-auto rounded-[8px] border border-[#E2E8F0] bg-white p-2">
                            {createActivePlaces.map((place) => {
                              const placeDevices = createAssignedDevices.filter(
                                (d) => d.siteId === place.id
                              );
                              if (placeDevices.length === 0) return null;
                              const placeSelected = createPlaceIds.includes(place.id);
                              return (
                                <div key={place.id} className="space-y-1">
                                  <p className="text-[11px] font-semibold text-slate-600">
                                    {place.name}
                                    {placeSelected && (
                                      <span className="ml-1 font-normal text-[#123B32]">
                                        (All via site)
                                      </span>
                                    )}
                                  </p>
                                  <div className="space-y-1 pl-3">
                                    {placeDevices.map((dev) => (
                                      <label
                                        key={dev.id}
                                        className={`flex items-center justify-between gap-2 text-xs ${
                                          placeSelected
                                            ? 'cursor-not-allowed text-slate-400'
                                            : 'cursor-pointer text-slate-800'
                                        }`}
                                      >
                                        <span className="flex items-center gap-2">
                                          <input
                                            type="checkbox"
                                            checked={
                                              placeSelected || createDeviceIds.includes(dev.id)
                                            }
                                            disabled={placeSelected}
                                            onChange={() =>
                                              setCreateDeviceIds((prev) =>
                                                prev.includes(dev.id)
                                                  ? prev.filter((id) => id !== dev.id)
                                                  : [...prev, dev.id]
                                              )
                                            }
                                            className="rounded border-slate-300"
                                          />
                                          <span>{dev.name}</span>
                                        </span>
                                        <span className="font-mono text-[10px] text-slate-400">
                                          {dev.referenceId}
                                        </span>
                                      </label>
                                    ))}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </div>
              )}
            </div>

            {renderNotificationsSection(createNotif, setCreateNotif, 'user-create')}

            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setCreateOpen(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createUser.isPending || updateUserAccess.isPending}
              >
                {createUser.isPending || updateUserAccess.isPending
                  ? 'Creating...'
                  : 'Create User'}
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
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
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
            <form
              onSubmit={editForm.handleSubmit(onEditSubmit)}
              autoComplete="off"
              className="space-y-3.5"
            >
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-xs text-slate-600">
                <span className="font-medium text-slate-800">Organization:</span>{' '}
                {editingUserQuery.data.org?.name ??
                  editingUserQuery.data.organizationName ??
                  '—'}{' '}
                <span className="text-slate-400">
                  (Access is configured separately via Manage Access)
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Full Name</Label>
                  <Input {...editForm.register('name')} />
                  {editForm.formState.errors.name && (
                    <p className="text-xs text-red-600">
                      {editForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <Label>Username</Label>
                  <Input {...editForm.register('username')} />
                  {editForm.formState.errors.username && (
                    <p className="text-xs text-red-600">
                      {editForm.formState.errors.username.message}
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>New Password (optional)</Label>
                <div className="relative">
                  <Input
                    type={showEditPassword ? 'text' : 'password'}
                    disabled={currentUser?.id === editingUserQuery.data.id}
                    placeholder={
                      currentUser?.id === editingUserQuery.data.id
                        ? 'Use Change password from user menu'
                        : 'Leave blank to keep current password'
                    }
                    className="pr-10"
                    {...editForm.register('newPassword')}
                  />
                  <button
                    type="button"
                    disabled={currentUser?.id === editingUserQuery.data.id}
                    onClick={() => setShowEditPassword((p) => !p)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 disabled:opacity-40"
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

              {renderNotificationsSection(editNotif, setEditNotif, 'user-edit')}

              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setEditingUserId('')}>
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={updateUser.isPending || resetUserPassword.isPending}
                >
                  {updateUser.isPending || resetUserPassword.isPending
                    ? 'Saving...'
                    : 'Save Changes'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Manage Access Modal (APIs 30 & 31) */}
      <Dialog
        open={Boolean(accessUser)}
        onOpenChange={(open) => {
          if (!open) {
            setAccessUser(null);
            setAccessError('');
            setAccessFromCreate(false);
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Manage Access · {accessUser?.name ?? accessUser?.fullName}
            </DialogTitle>
          </DialogHeader>

          {accessFromCreate && (
            <div className="rounded-[8px] border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-[#123B32]">
              This new user starts with <strong>Selected</strong> access and initially sees nothing.
              Choose &quot;All locations and devices&quot; or select specific locations and devices
              below.
            </div>
          )}

          {accessError && (
            <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {accessError}
            </div>
          )}

          {userAccessQuery.isLoading || accessOrgQuery.isLoading ? (
            <LoadingSkeleton rows={5} />
          ) : userAccessQuery.isError ? (
            <ErrorState
              message={getUserErrorMessage(
                userAccessQuery.error,
                'Unable to load user access configuration.'
              )}
              onRetry={() => void userAccessQuery.refetch()}
            />
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                <label
                  className={`flex items-start gap-2.5 rounded-[10px] border p-3 cursor-pointer transition ${
                    accessTypeDraft === 'ALL'
                      ? 'border-[#123B32] bg-emerald-50/50'
                      : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="user-access-type"
                    checked={accessTypeDraft === 'ALL'}
                    onChange={() => {
                      setAccessError('');
                      setAccessTypeOverride('ALL');
                    }}
                    className="mt-0.5 accent-[#123B32]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">
                      All locations and devices
                    </p>
                    <p className="text-xs text-slate-500">
                      User can view every active location and assigned device in their organization.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex items-start gap-2.5 rounded-[10px] border p-3 cursor-pointer transition ${
                    accessTypeDraft === 'SELECTED'
                      ? 'border-[#123B32] bg-emerald-50/50'
                      : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="user-access-type"
                    checked={accessTypeDraft === 'SELECTED'}
                    onChange={() => {
                      setAccessError('');
                      setAccessTypeOverride('SELECTED');
                    }}
                    className="mt-0.5 accent-[#123B32]"
                  />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">Selected only</p>
                    <p className="text-xs text-slate-500">
                      Grant access to specific locations (all their devices) or individual devices.
                    </p>
                  </div>
                </label>
              </div>

              {accessTypeDraft === 'SELECTED' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Locations (Active)
                      </Label>
                      <span className="text-xs text-slate-500">
                        {selectedPlaceIds.length} selected
                      </span>
                    </div>
                    {activeOrgPlaces.length === 0 ? (
                      <p className="rounded-[8px] border border-dashed border-[#E2E8F0] px-3 py-3 text-xs text-slate-400">
                        No active locations available in this organization.
                      </p>
                    ) : (
                      <div className="max-h-40 space-y-1.5 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-2.5">
                        {activeOrgPlaces.map((place) => {
                          const checked = selectedPlaceIds.includes(place.id);
                          return (
                            <label
                              key={place.id}
                              className="flex items-center justify-between gap-2 text-xs cursor-pointer text-slate-800"
                            >
                              <span className="flex items-center gap-2">
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => togglePlaceSelection(place.id)}
                                  className="rounded border-slate-300"
                                />
                                <span className="font-medium">{place.name}</span>
                              </span>
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                {place.type}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Label className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Devices (Grouped by Location)
                      </Label>
                      <span className="text-xs text-slate-500">
                        {selectedDeviceIds.length} selected
                      </span>
                    </div>
                    {assignedOrgDevices.length === 0 ? (
                      <p className="rounded-[8px] border border-dashed border-[#E2E8F0] px-3 py-3 text-xs text-slate-400">
                        No assigned devices available in this organization.
                      </p>
                    ) : (
                      <div className="max-h-48 space-y-2.5 overflow-y-auto rounded-[8px] border border-[#E2E8F0] p-2.5">
                        {activeOrgPlaces.map((place) => {
                          const placeDevices = assignedOrgDevices.filter(
                            (d) => d.siteId === place.id
                          );
                          if (placeDevices.length === 0) return null;
                          const placeSelected = selectedPlaceIds.includes(place.id);
                          return (
                            <div key={place.id} className="space-y-1">
                              <p className="text-[11px] font-semibold text-slate-600">
                                {place.name}
                                {placeSelected && (
                                  <span className="ml-1.5 font-normal text-[#123B32]">
                                    (All devices granted via location)
                                  </span>
                                )}
                              </p>
                              <div className="space-y-1 pl-3">
                                {placeDevices.map((dev) => {
                                  const checked =
                                    placeSelected || selectedDeviceIds.includes(dev.id);
                                  return (
                                    <label
                                      key={dev.id}
                                      className={`flex items-center justify-between gap-2 text-xs ${
                                        placeSelected
                                          ? 'cursor-not-allowed text-slate-500'
                                          : 'cursor-pointer text-slate-800'
                                      }`}
                                    >
                                      <span className="flex items-center gap-2">
                                        <input
                                          type="checkbox"
                                          checked={checked}
                                          disabled={placeSelected}
                                          onChange={() => toggleDeviceSelection(dev.id)}
                                          className="rounded border-slate-300"
                                        />
                                        <span>{dev.name}</span>
                                      </span>
                                      <span className="font-mono text-[10px] text-slate-400">
                                        {dev.referenceId}
                                      </span>
                                    </label>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  {selectedPlaceIds.length === 0 && selectedDeviceIds.length === 0 && (
                    <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-1.5">
                      Warning: Saving Selected access with no locations or devices checked means{' '}
                      <strong>this user will see nothing.</strong>
                    </p>
                  )}
                </div>
              )}
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setAccessUser(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveAccess}
              disabled={updateUserAccess.isPending || userAccessQuery.isLoading}
            >
              {updateUserAccess.isPending ? 'Saving...' : 'Save Access'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* User Details Modal */}
      <Dialog
        open={Boolean(detailUserId)}
        onOpenChange={(open) => !open && setDetailUserId('')}
      >
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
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
                    {detailUserQuery.data.accessType ?? 'SELECTED'}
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
                <div className="rounded-[8px] border border-[#E2E8F0] p-2.5 col-span-2 space-y-1">
                  <p className="text-slate-500">Notifications</p>
                  <p className="text-slate-800">
                    <span className="text-slate-500">Email Alerts:</span>{' '}
                    {detailUserQuery.data.emailNotificationEnabled ? 'Enabled' : 'Disabled'} (
                    {(detailUserQuery.data.emails ?? []).join(', ') || 'No emails'})
                  </p>
                  <p className="text-slate-800">
                    <span className="text-slate-500">SMS Alerts:</span>{' '}
                    {detailUserQuery.data.smsNotificationEnabled ? 'Enabled' : 'Disabled'} (
                    {detailUserQuery.data.mobile || 'No mobile'})
                  </p>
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

      {/* Reset Password Modal (API 29) */}
      <Dialog
        open={Boolean(resetPasswordUser)}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordUser(null);
            resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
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
                  placeholder="6 to 64 characters"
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

            <div className="space-y-1.5">
              <Label>Confirm Password</Label>
              <div className="relative">
                <Input
                  type={showConfirmResetPassword ? 'text' : 'password'}
                  placeholder="Re-enter new password"
                  className="pr-10"
                  {...resetPasswordForm.register('confirmPassword')}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmResetPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  aria-label={showConfirmResetPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmResetPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              {resetPasswordForm.formState.errors.confirmPassword && (
                <p className="text-xs text-red-600">
                  {resetPasswordForm.formState.errors.confirmPassword.message}
                </p>
              )}
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setResetPasswordUser(null);
                  resetPasswordForm.reset({ newPassword: '', confirmPassword: '' });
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
