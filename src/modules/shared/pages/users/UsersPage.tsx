import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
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
  Trash2,
  X,
} from "lucide-react";
import { useForm, useWatch } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";
import { Button } from "@/modules/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/modules/shared/components/ui/dialog";
import { Input } from "@/modules/shared/components/ui/input";
import { Label } from "@/modules/shared/components/ui/label";
import { Select } from "@/modules/shared/components/ui/select";
import { Switch } from "@/modules/shared/components/ui/switch";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/modules/shared/components/ui/tabs";
import { ConfirmDialog } from "@/modules/shared/components/common/ConfirmDialog";
import {
  DataTable,
  type ColumnDef,
} from "@/modules/shared/components/common/DataTable";
import { ErrorState } from "@/modules/shared/components/common/ErrorState";
import { FilterDropdown } from "@/modules/shared/components/common/FilterDropdown";
import { LoadingSkeleton } from "@/modules/shared/components/common/LoadingSkeleton";
import { PageHeader } from "@/modules/shared/components/common/PageHeader";
import { SearchInput } from "@/modules/shared/components/common/SearchInput";
import { StatusBadge } from "@/modules/shared/components/common/StatusBadge";
import { SuccessDialog } from "@/modules/shared/components/common/SuccessDialog";
import { AdminsTab } from "@/modules/super-admin/pages/users/AdminsTab";
import { SuperAdminsTab } from "@/modules/super-admin/pages/users/SuperAdminsTab";
import { UserAccessFields } from "./UserAccessFields";
import { ROUTES } from "@/config/routes";
import { useDebounce } from "@/modules/shared/hooks/useDebounce";
import { useAllAssignedDevices } from "@/modules/shared/queries/deviceQueries";
import { useAllPlaces } from "@/modules/shared/queries/placeQueries";
import { useAllOrganizations } from "@/modules/super-admin/queries/organizationQueries";
import {
  useCreateUser,
  useDeleteUser,
  useResetUserPassword,
  useUpdateUser,
  useUpdateUserAccess,
  useAllOrgUsers,
  useUpdateUserStatus,
  useUser,
  useUserAccess,
  useUsers,
} from "@/modules/shared/queries/userQueries";
import {
  getUserErrorMessage,
  userService,
} from "@/modules/shared/services/userService";
import { useAppSelector } from "@/redux/hooks";
import type {
  UpdateUserPayload,
  User,
  UserAccessType,
} from "@/modules/shared/types";
import { normalizeApiError } from "@/modules/shared/utils/errorHandler";
import { formatDate, formatDateTime } from "@/modules/shared/utils/formatters";

const USERNAME_REGEX = /^[a-z0-9._-]+$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MOBILE_REGEX = /^\+?\d{10,15}$/;

const createUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(
      USERNAME_REGEX,
      "Username may contain only lowercase letters, numbers, dots, underscores, and hyphens",
    ),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(64, "Password must be at most 64 characters"),
  orgId: z.string().min(1, "Please select an organization"),
});

const editUserSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must be at least 2 characters")
    .max(100, "Name must be at most 100 characters"),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must be at least 3 characters")
    .max(30, "Username must be at most 30 characters")
    .regex(
      USERNAME_REGEX,
      "Username may contain only lowercase letters, numbers, dots, underscores, and hyphens",
    ),
});

const resetPasswordSchema = z
  .object({
    newPassword: z
      .string()
      .min(6, "New password must be between 6 and 64 characters")
      .max(64, "New password must be between 6 and 64 characters"),
    confirmPassword: z.string().min(1, "Please confirm the new password"),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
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
  emailInput: "",
  emailError: "",
  mobile: "",
  mobileError: "",
  emailNotificationEnabled: false,
  smsNotificationEnabled: false,
  emailSwitchError: "",
  smsSwitchError: "",
};

export function UsersPage({
  panelMode = "super-admin",
  defaultOpenAdd = false,
  fixedOrgId,
}: {
  panelMode?: "super-admin" | "admin";
  defaultOpenAdd?: boolean;
  fixedOrgId?: string;
}) {
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdminPanel = panelMode === "super-admin";
  const hasFixedOrg = Boolean(fixedOrgId);
  const fixedOrgLabel =
    currentUser?.orgs?.find((o) => o.id === fixedOrgId)?.name ??
    fixedOrgId ??
    "";

  const [userTab, setUserTab] = useState<
    "super-admins" | "admins" | "org-users"
  >(isSuperAdminPanel ? "super-admins" : "org-users");
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 350);
  const [orgFilter, setOrgFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState("ALL");
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(defaultOpenAdd);
  const [showCreatePassword, setShowCreatePassword] = useState(false);
  const [createNotif, setCreateNotif] = useState<NotificationDraft>(
    emptyNotificationDraft,
  );
  const [createAccessType, setCreateAccessType] =
    useState<UserAccessType>("ALL");
  const [createPlaceIds, setCreatePlaceIds] = useState<string[]>([]);
  const [createDeviceIds, setCreateDeviceIds] = useState<string[]>([]);
  const [copyFromUserId, setCopyFromUserId] = useState("");
  const [isCopyingAccess, setIsCopyingAccess] = useState(false);

  const [editingUserId, setEditingUserId] = useState<string>("");
  const [editNotif, setEditNotif] = useState<NotificationDraft>(
    emptyNotificationDraft,
  );
  const [pendingEdit, setPendingEdit] = useState<{
    id: string;
    name: string;
    payload: UpdateUserPayload;
  } | null>(null);

  const [accessUser, setAccessUser] = useState<User | null>(null);
  const [accessTypeOverride, setAccessTypeOverride] =
    useState<UserAccessType | null>(null);
  const [placeIdsOverride, setPlaceIdsOverride] = useState<string[] | null>(
    null,
  );
  const [deviceIdsOverride, setDeviceIdsOverride] = useState<string[] | null>(
    null,
  );
  const [accessError, setAccessError] = useState("");

  const [togglingUser, setTogglingUser] = useState<User | null>(null);
  const [deletingUser, setDeletingUser] = useState<User | null>(null);
  const [resetPasswordUser, setResetPasswordUser] = useState<User | null>(null);
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showConfirmResetPassword, setShowConfirmResetPassword] =
    useState(false);
  const [successInfo, setSuccessInfo] = useState<{
    title: string;
    message: string;
  } | null>(null);

  // Backend scopes GET /api/organizations to assigned orgs for ADMIN
  const { data: orgs = [] } = useAllOrganizations(
    { status: "all" },
    !hasFixedOrg,
  );
  const activeOrgs = orgs.filter((o) => o.status === "Active");

  const effectiveOrgId = hasFixedOrg
    ? fixedOrgId
    : orgFilter === "ALL"
      ? undefined
      : orgFilter;

  const { data, isLoading, isError, error, refetch } = useUsers(
    {
      page,
      limit: 10,
      search: debouncedSearch,
      orgId: effectiveOrgId,
      status: statusFilter === "ALL" ? "all" : statusFilter.toLowerCase(),
    },
    !hasFixedOrg || Boolean(effectiveOrgId),
  );

  const editingUserQuery = useUser(editingUserId);

  const accessUserId = accessUser?.id ?? "";
  const accessOrgId = accessUser?.orgId ?? accessUser?.organizationId ?? "";
  const userAccessQuery = useUserAccess(accessUserId);
  const accessPlacesQuery = useAllPlaces(
    {
      orgId: accessOrgId || undefined,
      status: "active",
    },
    Boolean(accessUser) && Boolean(accessOrgId),
  );
  const accessDevicesQuery = useAllAssignedDevices(
    accessOrgId,
    Boolean(accessUser) && Boolean(accessOrgId),
  );

  const createUser = useCreateUser();
  const updateUser = useUpdateUser();
  const updateUserStatus = useUpdateUserStatus();
  const deleteUser = useDeleteUser();
  const resetUserPassword = useResetUserPassword();
  const updateUserAccess = useUpdateUserAccess();

  const createForm = useForm<CreateUserFormValues>({
    resolver: zodResolver(createUserSchema),
    defaultValues: {
      name: "",
      username: "",
      password: "",
      orgId: fixedOrgId || (activeOrgs[0]?.id ?? ""),
    },
  });

  const watchedCreateOrgId = useWatch({
    control: createForm.control,
    name: "orgId",
  });
  const createPlacesQuery = useAllPlaces(
    {
      orgId: watchedCreateOrgId || undefined,
      status: "active",
    },
    createOpen && Boolean(watchedCreateOrgId),
  );
  const createDevicesQuery = useAllAssignedDevices(
    watchedCreateOrgId,
    createOpen && Boolean(watchedCreateOrgId),
  );
  const copyUsersQuery = useAllOrgUsers(
    watchedCreateOrgId,
    createOpen && Boolean(watchedCreateOrgId),
  );

  const editForm = useForm<EditUserFormValues>({
    resolver: zodResolver(editUserSchema),
    defaultValues: {
      name: "",
      username: "",
    },
  });

  const resetPasswordForm = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: {
      newPassword: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (editingUserId && editingUserQuery.data) {
      const u = editingUserQuery.data;
      editForm.reset({
        name: u.name ?? u.fullName,
        username: u.username,
      });
    }
  }, [editingUserId, editingUserQuery.data, editForm]);

  const accessTypeDraft: UserAccessType =
    accessTypeOverride ??
    userAccessQuery.data?.accessType ??
    accessUser?.accessType ??
    "SELECTED";
  const selectedPlaceIds =
    placeIdsOverride ?? userAccessQuery.data?.places.map((p) => p.id) ?? [];
  const selectedDeviceIds =
    deviceIdsOverride ?? userAccessQuery.data?.devices.map((d) => d.id) ?? [];

  const activeOrgPlaces = accessPlacesQuery.data ?? [];
  const assignedOrgDevices = accessDevicesQuery.data ?? [];

  const addEmailToDraft = (
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
    draft: NotificationDraft,
  ) => {
    const cleaned = draft.emailInput.trim().toLowerCase();
    if (!cleaned) return;
    if (cleaned.length > 254 || !EMAIL_REGEX.test(cleaned)) {
      setter((prev) => ({
        ...prev,
        emailError: "Enter a valid email address (max 254 chars).",
      }));
      return;
    }
    if (draft.emails.includes(cleaned)) {
      setter((prev) => ({
        ...prev,
        emailError: "This email is already added.",
      }));
      return;
    }
    if (draft.emails.length >= 5) {
      setter((prev) => ({
        ...prev,
        emailError: "A maximum of 5 emails is allowed.",
      }));
      return;
    }
    setter((prev) => ({
      ...prev,
      emails: [...prev.emails, cleaned],
      emailInput: "",
      emailError: "",
      emailSwitchError: "",
    }));
  };

  const removeEmailFromDraft = (
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
    email: string,
  ) => {
    setter((prev) => ({
      ...prev,
      emails: prev.emails.filter((e) => e !== email),
      emailError: "",
      emailSwitchError: "",
    }));
  };

  const validateNotificationDraft = (
    draft: NotificationDraft,
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
  ): { valid: boolean; cleanedMobile: string | null } => {
    let valid = true;
    const strippedMobile = draft.mobile.replace(/[\s-]+/g, "").trim();
    if (strippedMobile && !MOBILE_REGEX.test(strippedMobile)) {
      setter((prev) => ({
        ...prev,
        mobileError:
          "Mobile number must contain 10 to 15 digits with optional leading +.",
      }));
      valid = false;
    } else {
      setter((prev) => ({ ...prev, mobileError: "" }));
    }

    if (draft.emailNotificationEnabled && draft.emails.length === 0) {
      setter((prev) => ({
        ...prev,
        emailSwitchError:
          "Add at least one email before enabling email notifications.",
      }));
      valid = false;
    }

    if (draft.smsNotificationEnabled && !strippedMobile) {
      setter((prev) => ({
        ...prev,
        smsSwitchError:
          "Add a mobile number before enabling SMS notifications.",
      }));
      valid = false;
    }

    return { valid, cleanedMobile: strippedMobile || null };
  };

  const openCreateModal = () => {
    setShowCreatePassword(false);
    setCreateNotif(emptyNotificationDraft);
    setCreateAccessType("ALL");
    setCreatePlaceIds([]);
    setCreateDeviceIds([]);
    setCopyFromUserId("");
    createForm.reset({
      name: "",
      username: "",
      password: "",
      orgId: fixedOrgId || (activeOrgs[0]?.id ?? ""),
    });
    setCreateOpen(true);
  };

  const handleCopyFromUser = async (sourceUserId: string) => {
    setCopyFromUserId(sourceUserId);
    if (!sourceUserId) return;

    setIsCopyingAccess(true);
    try {
      const access = await userService.getUserAccess(sourceUserId);
      setCreateAccessType(access.accessType);

      if (access.accessType === "ALL") {
        setCreatePlaceIds([]);
        setCreateDeviceIds([]);
        toast.success("Copied access: All locations and devices.");
        return;
      }

      const activePlaceIds = new Set(
        (createPlacesQuery.data ?? []).map((p) => p.id),
      );
      const activeDeviceIds = new Set(
        (createDevicesQuery.data ?? []).map((d) => d.id),
      );

      const copiedPlaceIds = access.places.map((p) => p.id);
      const copiedDeviceIds = access.devices.map((d) => d.id);
      const validPlaces = copiedPlaceIds.filter((id) => activePlaceIds.has(id));
      const validDevices = copiedDeviceIds.filter((id) =>
        activeDeviceIds.has(id),
      );
      const skipped =
        copiedPlaceIds.length -
        validPlaces.length +
        (copiedDeviceIds.length - validDevices.length);

      setCreatePlaceIds(validPlaces);
      setCreateDeviceIds(validDevices);

      if (skipped > 0) {
        toast.success(
          `Copied ${validPlaces.length} location(s) and ${validDevices.length} device(s) (${skipped} inactive/returned skipped).`,
        );
      } else {
        toast.success(
          `Copied ${validPlaces.length} location(s) and ${validDevices.length} device(s).`,
        );
      }
    } catch (err) {
      toast.error(
        getUserErrorMessage(err, "Unable to copy access from selected user."),
      );
    } finally {
      setIsCopyingAccess(false);
    }
  };

  const openEditModal = (u: User) => {
    setPendingEdit(null);
    editForm.reset({
      name: u.name ?? u.fullName,
      username: u.username,
    });
    setEditNotif({
      emails: u.emails ?? [],
      emailInput: "",
      emailError: "",
      mobile: u.mobile ?? "",
      mobileError: "",
      emailNotificationEnabled: Boolean(u.emailNotificationEnabled),
      smsNotificationEnabled: Boolean(u.smsNotificationEnabled),
      emailSwitchError: "",
      smsSwitchError: "",
    });
    setEditingUserId(u.id);
  };

  const openManageAccessModal = (u: User) => {
    setAccessError("");
    setAccessTypeOverride(null);
    setPlaceIdsOverride(null);
    setDeviceIdsOverride(null);
    setAccessUser(u);
  };

  const openResetPasswordModal = (u: User) => {
    if (currentUser?.id === u.id) return;
    setShowResetPassword(false);
    setShowConfirmResetPassword(false);
    resetPasswordForm.reset({ newPassword: "", confirmPassword: "" });
    setResetPasswordUser(u);
  };

  const onCreateSubmit = async (values: CreateUserFormValues) => {
    if (createUser.isPending) return;
    if (!values.orgId) {
      toast.error("Please select a valid organization.");
      return;
    }

    const { valid, cleanedMobile } = validateNotificationDraft(
      createNotif,
      setCreateNotif,
    );
    if (!valid) return;

    try {
      const created = await createUser.mutateAsync({
        name: values.name.trim(),
        username: values.username.trim().toLowerCase(),
        password: values.password,
        orgId: values.orgId,
        accessType: createAccessType,
        ...(createAccessType === "SELECTED"
          ? {
              placeIds: createPlaceIds,
              deviceIds: createDeviceIds,
            }
          : {}),
        emails: createNotif.emails,
        mobile: cleanedMobile,
        emailNotificationEnabled: createNotif.emailNotificationEnabled,
        smsNotificationEnabled: createNotif.smsNotificationEnabled,
      });
      setCreateOpen(false);
      createForm.reset();
      const isEmptySelected =
        createAccessType === "SELECTED" &&
        createPlaceIds.length === 0 &&
        createDeviceIds.length === 0;
      setSuccessInfo({
        title: "User Created",
        message: isEmptySelected
          ? `"${created.name ?? created.fullName}" created. Warning: Selected access has no locations or devices checked, so this user will see nothing.`
          : `"${created.name ?? created.fullName}" has been created with ${
              createAccessType === "ALL"
                ? "All locations and devices"
                : `${createPlaceIds.length} location(s) and ${createDeviceIds.length} device(s)`
            } access.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getUserErrorMessage(err, "Unable to create user.");
      if (normalized.status === 409) {
        createForm.setError("username", { message: "Username already taken." });
      } else if (msg.toLowerCase().includes("email notification")) {
        setCreateNotif((prev) => ({ ...prev, emailSwitchError: msg }));
      } else if (msg.toLowerCase().includes("sms notification")) {
        setCreateNotif((prev) => ({ ...prev, smsSwitchError: msg }));
      } else if (msg.toLowerCase().includes("mobile")) {
        setCreateNotif((prev) => ({ ...prev, mobileError: msg }));
      } else if (msg.toLowerCase().includes("email")) {
        setCreateNotif((prev) => ({ ...prev, emailError: msg }));
      }
      toast.error(msg);
    }
  };

  const onEditSubmit = (values: EditUserFormValues) => {
    const loaded = editingUserQuery.data;
    if (!loaded) return;

    const { valid, cleanedMobile } = validateNotificationDraft(
      editNotif,
      setEditNotif,
    );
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
    if (
      JSON.stringify(editNotif.emails) !== JSON.stringify(loaded.emails ?? [])
    ) {
      payload.emails = editNotif.emails;
    }
    if (cleanedMobile !== (loaded.mobile ?? null)) {
      payload.mobile = cleanedMobile;
    }
    if (
      editNotif.emailNotificationEnabled !==
      Boolean(loaded.emailNotificationEnabled)
    ) {
      payload.emailNotificationEnabled = editNotif.emailNotificationEnabled;
    }
    if (
      editNotif.smsNotificationEnabled !==
      Boolean(loaded.smsNotificationEnabled)
    ) {
      payload.smsNotificationEnabled = editNotif.smsNotificationEnabled;
    }

    if (Object.keys(payload).length === 0) {
      toast.info("No changes to save.");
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
      setEditingUserId("");
      setSuccessInfo({
        title: "User Updated",
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getUserErrorMessage(err, "Unable to update user.");
      if (normalized.status === 409) {
        editForm.setError("username", { message: "Username already taken." });
      } else if (msg.toLowerCase().includes("email notification")) {
        setEditNotif((prev) => ({ ...prev, emailSwitchError: msg }));
      } else if (msg.toLowerCase().includes("sms notification")) {
        setEditNotif((prev) => ({ ...prev, smsSwitchError: msg }));
      } else if (msg.toLowerCase().includes("mobile")) {
        setEditNotif((prev) => ({ ...prev, mobileError: msg }));
      } else if (msg.toLowerCase().includes("email")) {
        setEditNotif((prev) => ({ ...prev, emailError: msg }));
      }
      setPendingEdit(null);
      toast.error(msg);
    }
  };

  const confirmToggleStatus = async () => {
    if (!togglingUser || updateUserStatus.isPending) return;
    const currentIsActive =
      togglingUser.isActive ?? togglingUser.status === "Active";
    const nextIsActive = !currentIsActive;
    try {
      await updateUserStatus.mutateAsync({
        id: togglingUser.id,
        payload: { isActive: nextIsActive },
      });
      const name = togglingUser.name ?? togglingUser.fullName;
      setTogglingUser(null);
      setSuccessInfo({
        title: "User Status Updated",
        message: `"${name}" is now ${nextIsActive ? "Active" : "Inactive"}.`,
      });
    } catch (err) {
      setTogglingUser(null);
      toast.error(getUserErrorMessage(err, "Unable to update user status."));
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
      resetPasswordForm.reset({ newPassword: "", confirmPassword: "" });
      setResetPasswordUser(null);
      setSuccessInfo({
        title: "Password Reset",
        message: `${
          result?.message ||
          `Password for "${userName}" has been reset successfully.`
        } Share the new password securely with the user; they can change it later from their user menu.`,
      });
    } catch (err) {
      toast.error(getUserErrorMessage(err, "Unable to reset user password."));
    }
  };

  const togglePlaceSelection = (placeId: string) => {
    setAccessError("");
    setPlaceIdsOverride((prev) => {
      const base = prev ?? userAccessQuery.data?.places.map((p) => p.id) ?? [];
      return base.includes(placeId)
        ? base.filter((id) => id !== placeId)
        : [...base, placeId];
    });
  };

  const toggleDeviceSelection = (deviceId: string) => {
    setAccessError("");
    setDeviceIdsOverride((prev) => {
      const base = prev ?? userAccessQuery.data?.devices.map((d) => d.id) ?? [];
      return base.includes(deviceId)
        ? base.filter((id) => id !== deviceId)
        : [...base, deviceId];
    });
  };

  const handleSaveAccess = async () => {
    if (!accessUser || updateUserAccess.isPending) return;
    setAccessError("");

    const placeIds = accessTypeDraft === "SELECTED" ? selectedPlaceIds : [];
    const deviceIds = accessTypeDraft === "SELECTED" ? selectedDeviceIds : [];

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
        accessTypeDraft === "SELECTED" &&
        placeIds.length === 0 &&
        deviceIds.length === 0;
      setAccessUser(null);
      setSuccessInfo({
        title: "Access Updated",
        message: isEmptySelected
          ? `Access saved for "${userName}". Warning: This user will see nothing.`
          : `Access configuration for "${userName}" has been saved.`,
      });
    } catch (err) {
      const normalized = normalizeApiError(err);
      const msg = getUserErrorMessage(err, "Unable to update user access.");
      setAccessError(msg);
      toast.error(msg);
      if (normalized.status === 400) {
        void Promise.all([
          userAccessQuery.refetch(),
          accessPlacesQuery.refetch(),
          accessDevicesQuery.refetch(),
        ]);
      }
    }
  };

  const renderNotificationsSection = (
    draft: NotificationDraft,
    setter: React.Dispatch<React.SetStateAction<NotificationDraft>>,
    idPrefix: string,
  ) => (
    <div className="space-y-4 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
      <p className="text-[15px] font-semibold text-slate-900">
        Notification Settings
      </p>

      <div className="space-y-1">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-email-input`} className="text-[14px]">
            Emails
          </Label>
          <div className="flex items-center gap-2">
            <Input
              id={`${idPrefix}-email-input`}
              type="email"
              placeholder="operator@example.com"
              value={draft.emailInput}
              onChange={(e) =>
                setter((prev) => ({
                  ...prev,
                  emailInput: e.target.value,
                  emailError: "",
                }))
              }
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addEmailToDraft(setter, draft);
                }
              }}
            />
            <Button
              type="button"
              variant="outline"
              className="shrink-0"
              onClick={() => addEmailToDraft(setter, draft)}
              disabled={draft.emails.length >= 5}
            >
              Add
            </Button>
          </div>
        </div>
        {draft.emailError && (
          <p className="text-[13px] font-medium text-red-600 animate-card-enter">
            {draft.emailError}
          </p>
        )}
        {draft.emails.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-1">
            {draft.emails.map((email) => (
              <span
                key={email}
                className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-white px-3 py-1 text-[13px] font-medium text-slate-800 animate-card-enter"
              >
                {email}
                <button
                  type="button"
                  onClick={() => removeEmailFromDraft(setter, email)}
                  className="text-slate-500 hover:text-red-600"
                  aria-label={`Remove ${email}`}
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      <div className="space-y-1">
        <div className="space-y-2">
          <Label htmlFor={`${idPrefix}-mobile`} className="text-[14px]">
            Mobile Number
          </Label>
          <Input
            id={`${idPrefix}-mobile`}
            placeholder="e.g. +919876543211"
            value={draft.mobile}
            onChange={(e) =>
              setter((prev) => ({
                ...prev,
                mobile: e.target.value,
                mobileError: "",
                smsSwitchError: "",
              }))
            }
          />
        </div>
        {draft.mobileError && (
          <p className="text-[13px] font-medium text-red-600 animate-card-enter">
            {draft.mobileError}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2.5">
            <span className="text-[14px] font-semibold text-slate-800">
              Email alerts
            </span>
            <Switch
              checked={draft.emailNotificationEnabled}
              disabled={
                !draft.emailNotificationEnabled && draft.emails.length === 0
              }
              onCheckedChange={(checked) =>
                setter((prev) => ({
                  ...prev,
                  emailNotificationEnabled: checked,
                  emailSwitchError: "",
                }))
              }
            />
          </div>
          {draft.emailSwitchError && (
            <p className="text-[13px] font-medium text-red-700 animate-card-enter">
              {draft.emailSwitchError}
            </p>
          )}
        </div>

        <div className="space-y-1">
          <div className="flex items-center justify-between rounded-[8px] border border-[#E2E8F0] bg-white px-3 py-2.5">
            <span className="text-[14px] font-semibold text-slate-800">
              SMS alerts
            </span>
            <Switch
              checked={draft.smsNotificationEnabled}
              disabled={!draft.smsNotificationEnabled && !draft.mobile.trim()}
              onCheckedChange={(checked) =>
                setter((prev) => ({
                  ...prev,
                  smsNotificationEnabled: checked,
                  smsSwitchError: "",
                }))
              }
            />
          </div>
          {draft.smsSwitchError && (
            <p className="text-[13px] font-medium text-red-700 animate-card-enter">
              {draft.smsSwitchError}
            </p>
          )}
        </div>
      </div>
    </div>
  );

  const columns: ColumnDef<User>[] = [
    {
      key: "username",
      header: "Username",
      render: (u) => (
        <span className="font-semibold text-slate-900">{u.username}</span>
      ),
    },
    {
      key: "password",
      header: "Password",
      render: (u) => (
        <span className="font-mono text-[15px] text-slate-800">
          {u.password || "—"}
        </span>
      ),
    },
    {
      key: "org",
      header: "Organization",
      render: (u) => (
        <div className="flex items-center gap-1.5">
          <span className="text-[15px] text-slate-800">
            {u.org?.name ?? u.organizationName ?? "—"}
          </span>
          {u.org && !u.org.isActive && (
            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[13px] font-semibold text-slate-700">
              Inactive
            </span>
          )}
        </div>
      ),
    },
    {
      key: "accessType",
      header: "Access",
      render: (u) => {
        if (u.accessType === "ALL") {
          return (
            <span className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[13px] font-medium text-[#123B32]">
              All Locations &amp; Devices
            </span>
          );
        }

        const places = u.accessPlaces ?? [];
        const devices = u.accessDevices ?? [];

        if (places.length === 0 && devices.length === 0) {
          return (
            <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[13px] font-semibold text-amber-800">
              No access assigned
            </span>
          );
        }

        return (
          <div className="flex flex-wrap gap-2 min-w-[220px] max-w-[360px]">
            {places.map((place) => (
              <span
                key={`p-${place.id}`}
                className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[13px] font-semibold text-[#123B32]"
              >
                {place.name} · All devices
              </span>
            ))}
            {devices.map((dev) => (
              <span
                key={`d-${dev.id}`}
                className="inline-flex items-center rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-[13px] font-semibold text-slate-800"
              >
                {dev.place ? `${dev.place.name} · ` : ""}
                {dev.name || dev.serialNo}
              </span>
            ))}
          </div>
        );
      },
    },
    {
      key: "alerts",
      header: "Alerts",
      render: (u) => (
        <div className="flex items-center gap-2">
          <span
            title={
              u.emailNotificationEnabled
                ? `Email alerts enabled (${(u.emails ?? []).length})`
                : "Email alerts disabled"
            }
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              u.emailNotificationEnabled
                ? "border-emerald-200 bg-emerald-50 text-[#123B32]"
                : "border-slate-200 bg-slate-50 text-slate-300"
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
          </span>
          <span
            title={
              u.smsNotificationEnabled
                ? `SMS alerts enabled (${u.mobile ?? ""})`
                : "SMS alerts disabled"
            }
            className={`inline-flex h-6 w-6 items-center justify-center rounded-full border ${
              u.smsNotificationEnabled
                ? "border-emerald-200 bg-emerald-50 text-[#123B32]"
                : "border-slate-200 bg-slate-50 text-slate-300"
            }`}
          >
            <MessageSquare className="h-3.5 w-3.5" />
          </span>
        </div>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (u) => <StatusBadge status={u.status} />,
    },
    {
      key: "lastLoginAt",
      header: "Last Login",
      render: (u) => (
        <span className="text-[14px] text-slate-600">
          {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : "Never"}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Created",
      render: (u) => (
        <span className="text-[14px] text-slate-600">
          {formatDate(u.createdAt)}
        </span>
      ),
    },
    {
      key: "actions",
      header: "Actions",
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        return (
          <div
            className="flex items-center gap-1"
            onClick={(e) => e.stopPropagation()}
          >
            <Button
              variant="ghost"
              size="icon"
              title="Edit user"
              onClick={() => openEditModal(u)}
            >
              <Edit className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title="Manage access"
              onClick={() => openManageAccessModal(u)}
            >
              <SlidersHorizontal className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              title={
                isSelf
                  ? "Cannot deactivate your own account"
                  : u.isActive
                    ? "Deactivate"
                    : "Activate"
              }
              disabled={updateUserStatus.isPending || isSelf}
              onClick={() => setTogglingUser(u)}
            >
              <Power className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="text-red-600 hover:bg-red-50 hover:text-red-700 disabled:text-slate-300"
              title={isSelf ? "Cannot delete your own account" : "Delete user"}
              aria-label={`Delete ${u.name ?? u.fullName}`}
              disabled={deleteUser.isPending || isSelf}
              onClick={() => setDeletingUser(u)}
            >
              <Trash2 className="h-4 w-4" />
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
          {!hasFixedOrg && (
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
              { label: "Active", value: "active" },
              { label: "Inactive", value: "inactive" },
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
        errorMessage={getUserErrorMessage(error, "Unable to load users.")}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        emptyTitle={
          debouncedSearch
            ? "No users match your search"
            : "No user accounts found"
        }
      />
    </div>
  );

  return (
    <div className="space-y-5">
      <PageHeader
        title="User Management"
        breadcrumbs={[
          {
            label: "Dashboard",
            to: isSuperAdminPanel
              ? ROUTES.SUPER_ADMIN.DASHBOARD
              : ROUTES.ADMIN.DASHBOARD,
          },
          { label: "Users" },
        ]}
        actions={
          !isSuperAdminPanel || userTab === "org-users" ? (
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
          onValueChange={(v) =>
            setUserTab(v as "super-admins" | "admins" | "org-users")
          }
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
            className="space-y-4"
          >
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1">
                <div className="space-y-2">
                  <Label required>Full Name</Label>
                  <Input
                    placeholder="e.g. Mall Operator"
                    {...createForm.register("name")}
                  />
                </div>
                {createForm.formState.errors.name && (
                  <p className="text-[13px] font-medium text-red-600">
                    {createForm.formState.errors.name.message}
                  </p>
                )}
              </div>
              <div className="space-y-1">
                <div className="space-y-2">
                  <Label required>Username</Label>
                  <Input
                    placeholder="e.g. operator1"
                    {...createForm.register("username")}
                  />
                </div>
                {createForm.formState.errors.username && (
                  <p className="text-[13px] font-medium text-red-600">
                    {createForm.formState.errors.username.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1">
              <div className="space-y-2">
                <Label required>Password</Label>
                <div className="relative">
                  <Input
                    type={showCreatePassword ? "text" : "password"}
                    placeholder="6 to 64 characters"
                    className="pr-10"
                    {...createForm.register("password")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowCreatePassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={
                      showCreatePassword ? "Hide password" : "Show password"
                    }
                  >
                    {showCreatePassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
              {createForm.formState.errors.password && (
                <p className="text-[13px] font-medium text-red-600">
                  {createForm.formState.errors.password.message}
                </p>
              )}
            </div>

            <div className="space-y-1">
              <div className="space-y-2">
                <Label required>Organization</Label>
                {hasFixedOrg ? (
                  <Input
                    value={fixedOrgLabel}
                    readOnly
                    disabled
                    className="bg-slate-50"
                  />
                ) : (
                  <Select
                    options={[
                      { label: "Select organization", value: "" },
                      ...activeOrgs.map((o) => ({ label: o.name, value: o.id })),
                    ]}
                    {...createForm.register("orgId", {
                      onChange: () => {
                        setCopyFromUserId("");
                        setCreatePlaceIds([]);
                        setCreateDeviceIds([]);
                      },
                    })}
                  />
                )}
              </div>
              {createForm.formState.errors.orgId && (
                <p className="text-[13px] font-medium text-red-600">
                  {createForm.formState.errors.orgId.message}
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <p className="text-[15px] font-semibold text-slate-900">
                Location &amp; Device Access
              </p>
              <div className="space-y-2">
                <Label htmlFor="copy-access-user">Copy access from user</Label>
                <Select
                  id="copy-access-user"
                  value={copyFromUserId}
                  disabled={
                    !watchedCreateOrgId ||
                    copyUsersQuery.isLoading ||
                    isCopyingAccess ||
                    (copyUsersQuery.data ?? []).length === 0
                  }
                  onChange={(e) => void handleCopyFromUser(e.target.value)}
                  options={[
                    {
                      label: !watchedCreateOrgId
                        ? "Select an organization first"
                        : copyUsersQuery.isLoading
                          ? "Loading users..."
                          : (copyUsersQuery.data ?? []).length === 0
                            ? "No existing users in this organization"
                            : "Select a user to copy access (optional)",
                      value: "",
                    },
                    ...(copyUsersQuery.data ?? []).map((u) => {
                      const summary =
                        u.accessType === "ALL"
                          ? "All"
                          : `${u.accessPlaces?.length ?? 0} loc, ${u.accessDevices?.length ?? 0} dev`;
                      const inactiveTag =
                        u.status === "Inactive" ? " (Inactive)" : "";
                      return {
                        label: `${u.name ?? u.fullName} (${u.username}) — ${summary}${inactiveTag}`,
                        value: u.id,
                      };
                    }),
                  ]}
                />
                {isCopyingAccess && (
                  <p className="text-[13px] font-medium text-[#123B32]">
                    Copying access...
                  </p>
                )}
              </div>
              <UserAccessFields
                accessType={createAccessType}
                onAccessTypeChange={setCreateAccessType}
                selectedPlaceIds={createPlaceIds}
                onTogglePlace={(placeId) =>
                  setCreatePlaceIds((prev) =>
                    prev.includes(placeId)
                      ? prev.filter((id) => id !== placeId)
                      : [...prev, placeId],
                  )
                }
                selectedDeviceIds={createDeviceIds}
                onToggleDevice={(deviceId) =>
                  setCreateDeviceIds((prev) =>
                    prev.includes(deviceId)
                      ? prev.filter((id) => id !== deviceId)
                      : [...prev, deviceId],
                  )
                }
                places={createPlacesQuery.data ?? []}
                assignedDevices={createDevicesQuery.data ?? []}
                isLoading={
                  createPlacesQuery.isLoading || createDevicesQuery.isLoading
                }
                hasOrganization={Boolean(watchedCreateOrgId)}
                radioGroupName="create-user-access-type"
              />
            </div>

            {renderNotificationsSection(
              createNotif,
              setCreateNotif,
              "user-create",
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setCreateOpen(false)}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={createUser.isPending || isCopyingAccess}
              >
                {createUser.isPending ? "Creating..." : "Create User"}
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
            setEditingUserId("");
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
                "Unable to load user details for editing.",
              )}
              onRetry={() => void editingUserQuery.refetch()}
            />
          ) : (
            <form
              onSubmit={editForm.handleSubmit(onEditSubmit)}
              autoComplete="off"
              className="space-y-4"
            >
              <div className="rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC] px-3.5 py-2.5 text-[14px] font-medium text-slate-800">
                <span className="font-medium text-slate-800">
                  Organization:
                </span>{" "}
                {editingUserQuery.data.org?.name ??
                  editingUserQuery.data.organizationName ??
                  "—"}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div className="space-y-1">
                  <div className="space-y-2">
                    <Label>Full Name</Label>
                    <Input {...editForm.register("name")} />
                  </div>
                  {editForm.formState.errors.name && (
                    <p className="text-[13px] font-medium text-red-600">
                      {editForm.formState.errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1">
                  <div className="space-y-2">
                    <Label>Username</Label>
                    <Input {...editForm.register("username")} />
                  </div>
                  {editForm.formState.errors.username && (
                    <p className="text-[13px] font-medium text-red-600">
                      {editForm.formState.errors.username.message}
                    </p>
                  )}
                </div>
              </div>

              {renderNotificationsSection(editNotif, setEditNotif, "user-edit")}

              <DialogFooter className="sm:justify-between">
                <Button
                  type="button"
                  variant="outline"
                  disabled={currentUser?.id === editingUserQuery.data.id}
                  title={
                    currentUser?.id === editingUserQuery.data.id
                      ? "Use Change password from your profile menu"
                      : "Reset password"
                  }
                  onClick={() => {
                    const target = editingUserQuery.data;
                    if (!target) return;
                    setEditingUserId("");
                    openResetPasswordModal(target);
                  }}
                >
                  <KeyRound className="h-4 w-4" />
                  Reset Password
                </Button>
                <div className="flex flex-col-reverse gap-3 sm:flex-row sm:items-center">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setEditingUserId("")}
                  >
                    Cancel
                  </Button>
                  <Button type="submit" disabled={updateUser.isPending}>
                    {updateUser.isPending ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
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
            setAccessError("");
          }
        }}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Manage Access · {accessUser?.name ?? accessUser?.fullName}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4">
            <div
              className="collapse-panel"
              data-open={Boolean(accessError)}
              aria-hidden={!accessError}
              inert={!accessError ? true : undefined}
            >
              <div className="collapse-panel-inner">
                {accessError && (
                  <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[13px] font-medium text-red-700 animate-card-enter">
                    {accessError}
                  </div>
                )}
              </div>
            </div>

            {userAccessQuery.isLoading ||
            accessPlacesQuery.isLoading ||
            accessDevicesQuery.isLoading ? (
              <LoadingSkeleton rows={5} />
            ) : userAccessQuery.isError ? (
              <ErrorState
                message={getUserErrorMessage(
                  userAccessQuery.error,
                  "Unable to load user access configuration.",
                )}
                onRetry={() => void userAccessQuery.refetch()}
              />
            ) : (
              <UserAccessFields
                accessType={accessTypeDraft}
                onAccessTypeChange={(next) => {
                  setAccessError("");
                  setAccessTypeOverride(next);
                }}
                selectedPlaceIds={selectedPlaceIds}
                onTogglePlace={togglePlaceSelection}
                selectedDeviceIds={selectedDeviceIds}
                onToggleDevice={toggleDeviceSelection}
                places={activeOrgPlaces}
                assignedDevices={assignedOrgDevices}
                radioGroupName="user-access-type"
              />
            )}
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => setAccessUser(null)}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleSaveAccess}
              disabled={updateUserAccess.isPending || userAccessQuery.isLoading}
            >
              {updateUserAccess.isPending ? "Saving..." : "Save Access"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Reset Password Modal (API 29) */}
      <Dialog
        open={Boolean(resetPasswordUser)}
        onOpenChange={(open) => {
          if (!open) {
            setResetPasswordUser(null);
            resetPasswordForm.reset({ newPassword: "", confirmPassword: "" });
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
            className="space-y-4"
          >
            <p className="text-sm font-medium text-slate-900">
              {resetPasswordUser?.name ?? resetPasswordUser?.fullName}{" "}
              <span className="font-normal text-slate-600">
                @{resetPasswordUser?.username}
              </span>
            </p>
            <div className="space-y-1">
              <div className="space-y-2">
                <Label>New Password</Label>
                <div className="relative">
                  <Input
                    type={showResetPassword ? "text" : "password"}
                    placeholder="6 to 64 characters"
                    className="pr-10"
                    {...resetPasswordForm.register("newPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowResetPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={
                      showResetPassword ? "Hide password" : "Show password"
                    }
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
                <Label>Confirm Password</Label>
                <div className="relative">
                  <Input
                    type={showConfirmResetPassword ? "text" : "password"}
                    placeholder="Re-enter new password"
                    className="pr-10"
                    {...resetPasswordForm.register("confirmPassword")}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmResetPassword((p) => !p)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-800"
                    aria-label={
                      showConfirmResetPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showConfirmResetPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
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
                  setResetPasswordUser(null);
                  resetPasswordForm.reset({
                    newPassword: "",
                    confirmPassword: "",
                  });
                }}
              >
                Cancel
              </Button>
              <Button type="submit" disabled={resetUserPassword.isPending}>
                {resetUserPassword.isPending
                  ? "Resetting..."
                  : "Reset Password"}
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
          (togglingUser?.isActive ?? togglingUser?.status === "Active")
            ? "deactivate"
            : "activate"
        } "${togglingUser?.name ?? togglingUser?.fullName}"?`}
        confirmLabel={
          (togglingUser?.isActive ?? togglingUser?.status === "Active")
            ? "Deactivate"
            : "Activate"
        }
        variant="warning"
        isLoading={updateUserStatus.isPending}
        onConfirm={confirmToggleStatus}
      />

      <ConfirmDialog
        open={Boolean(deletingUser)}
        onOpenChange={(open) => !open && setDeletingUser(null)}
        title="Delete User"
        description={`Permanently delete "${deletingUser?.name ?? deletingUser?.fullName}" (@${deletingUser?.username})? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={deleteUser.isPending}
        onConfirm={async () => {
          if (!deletingUser || deleteUser.isPending) return;
          try {
            await deleteUser.mutateAsync(deletingUser.id);
            const name = deletingUser.name ?? deletingUser.fullName;
            setDeletingUser(null);
            setSuccessInfo({
              title: "User Deleted",
              message: `"${name}" has been deleted permanently.`,
            });
          } catch (err) {
            setDeletingUser(null);
            toast.error(getUserErrorMessage(err, "Unable to delete user."));
          }
        }}
      />

      <SuccessDialog
        open={Boolean(successInfo)}
        onOpenChange={(open) => !open && setSuccessInfo(null)}
        title={successInfo?.title}
        message={successInfo?.message ?? ""}
      />
    </div>
  );
}
