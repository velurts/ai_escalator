import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate, useSearchParams } from 'react-router-dom';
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
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import {
  useCreateOrganization,
  useDeleteOrganization,
  useOrganization,
  useOrganizations,
  useUpdateOrganization,
  useUpdateOrganizationStatus,
} from '@/modules/super-admin/queries/organizationQueries';
import {
  getOrganizationErrorMessage,
  type UpdateOrganizationPayload,
  type UpdateOrganizationPlacePayload,
} from '@/modules/super-admin/services/organizationService';
import { useDebounce } from '@/modules/shared/hooks/useDebounce';
import { useAppSelector } from '@/redux/hooks';
import type { EntityStatus, Organization } from '@/modules/shared/types';
import { formatDate } from '@/modules/shared/utils/formatters';

const placeRowSchema = z.object({
  placeId: z.string().optional(),
  name: z
    .string()
    .trim()
    .min(2, 'Location name must be between 2 and 100 characters')
    .max(100, 'Location name must be between 2 and 100 characters'),
  type: z.enum(['LIFT', 'ESCALATOR']),
  address: z.string().trim().max(200, 'Address must be at most 200 characters'),
  city: z.string().trim().max(200, 'City must be at most 200 characters'),
  isActive: z.boolean(),
  activeDevices: z.number().optional(),
});

const orgSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Organization name must be between 2 and 100 characters')
    .max(100, 'Organization name must be between 2 and 100 characters'),
  places: z
    .array(placeRowSchema)
    .max(200, 'A maximum of 200 places is allowed per request')
    .superRefine((places, ctx) => {
      const seen = new Set<string>();
      places.forEach((place, idx) => {
        const key = place.name.trim().toLowerCase();
        if (!key) return;
        if (seen.has(key)) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: 'Duplicate location names are not allowed in the same request.',
            path: [idx, 'name'],
          });
        } else {
          seen.add(key);
        }
      });
    }),
});

type OrgFormValues = z.infer<typeof orgSchema>;

export function OrganizationsPage({ defaultOpenAdd = false }: { defaultOpenAdd?: boolean }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdmin = currentUser?.role === 'Super Admin';
  const detailsRoute = (orgId: string) =>
    isSuperAdmin
      ? ROUTES.SUPER_ADMIN.ORGANIZATION_DETAILS(orgId)
      : ROUTES.ADMIN.ORGANIZATION_DETAILS(orgId);
  const dashboardRoute = isSuperAdmin ? ROUTES.SUPER_ADMIN.DASHBOARD : ROUTES.ADMIN.DASHBOARD;

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [createOpen, setCreateOpen] = useState(defaultOpenAdd && isSuperAdmin);
  const [editingOrgId, setEditingOrgId] = useState<string>('');
  const editParam = isSuperAdmin ? (searchParams.get('edit') ?? '') : '';
  const activeEditingOrgId = editingOrgId || editParam;
  const [formError, setFormError] = useState<string>('');
  const [removedState, setRemovedState] = useState<{ orgId: string; ids: string[] }>({
    orgId: '',
    ids: [],
  });
  const removedPlaceIds = removedState.orgId === activeEditingOrgId ? removedState.ids : [];
  const [pendingEdit, setPendingEdit] = useState<{
    id: string;
    name: string;
    payload: UpdateOrganizationPayload;
  } | null>(null);
  const [togglingOrg, setTogglingOrg] = useState<Organization | null>(null);
  const [deletingOrg, setDeletingOrg] = useState<Organization | null>(null);
  const [pendingPlaceRemoval, setPendingPlaceRemoval] = useState<{
    index: number;
    placeId?: string;
    name: string;
  } | null>(null);
  const [blockedPlaceRemoval, setBlockedPlaceRemoval] = useState<{
    name: string;
    activeDevices: number;
  } | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useOrganizations({
    page,
    pageSize: 10,
    search: debouncedSearch,
    status: statusFilter,
  });

  const { data: allOrgsSummary } = useOrganizations({ page: 1, pageSize: 1, status: 'all' });
  const { data: activeOrgsSummary } = useOrganizations({
    page: 1,
    pageSize: 1,
    status: 'active',
  });
  const { data: inactiveOrgsSummary } = useOrganizations({
    page: 1,
    pageSize: 1,
    status: 'inactive',
  });
  const editingOrgQuery = useOrganization(isSuperAdmin ? activeEditingOrgId : '');

  const clearEditParam = () => {
    if (searchParams.has('edit')) {
      const next = new URLSearchParams(searchParams);
      next.delete('edit');
      setSearchParams(next, { replace: true });
    }
  };

  const totalOrganizations = allOrgsSummary?.total ?? data?.total ?? 0;
  const activeOrganizations = activeOrgsSummary?.total ?? 0;
  const inactiveOrganizations =
    inactiveOrgsSummary?.total ?? Math.max(0, totalOrganizations - activeOrganizations);

  const createOrg = useCreateOrganization();
  const updateOrg = useUpdateOrganization();
  const updateOrgStatus = useUpdateOrganizationStatus();
  const deleteOrg = useDeleteOrganization();

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    formState: { errors },
  } = useForm<OrgFormValues>({
    resolver: zodResolver(orgSchema),
    defaultValues: {
      name: '',
      places: [],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'places',
  });

  const watchedPlaces = useWatch({ control, name: 'places' });
  const isEditing = Boolean(activeEditingOrgId);
  const loadedEditOrg = editingOrgQuery.data;
  const isEditingInactiveOrg = Boolean(isEditing && loadedEditOrg && !loadedEditOrg.isActive);

  useEffect(() => {
    if (activeEditingOrgId && editingOrgQuery.data) {
      const org = editingOrgQuery.data;
      reset({
        name: org.name,
        places: (org.places ?? []).map((p) => ({
          placeId: p.id,
          name: p.name,
          type: p.type,
          address: p.address ?? '',
          city: p.city ?? '',
          isActive: p.isActive,
          activeDevices: p.activeDevices,
        })),
      });
    }
  }, [activeEditingOrgId, editingOrgQuery.data, reset]);

  const openCreateModal = () => {
    clearEditParam();
    setFormError('');
    setRemovedState({ orgId: '', ids: [] });
    setEditingOrgId('');
    setPendingEdit(null);
    reset({
      name: '',
      places: [],
    });
    setCreateOpen(true);
  };

  const openEditModal = (org: Organization) => {
    clearEditParam();
    setFormError('');
    setRemovedState({ orgId: org.id, ids: [] });
    setCreateOpen(false);
    setPendingEdit(null);
    reset({
      name: org.name,
      places: [],
    });
    setEditingOrgId(org.id);
  };

  const closeFormModal = () => {
    clearEditParam();
    setCreateOpen(false);
    setEditingOrgId('');
    setPendingEdit(null);
    setPendingPlaceRemoval(null);
    setBlockedPlaceRemoval(null);
    setFormError('');
    setRemovedState({ orgId: '', ids: [] });
  };

  const handleRemovePlaceRow = (index: number, placeId?: string) => {
    if (placeId && activeEditingOrgId) {
      setRemovedState((prev) => {
        const currentIds = prev.orgId === activeEditingOrgId ? prev.ids : [];
        return {
          orgId: activeEditingOrgId,
          ids: currentIds.includes(placeId) ? currentIds : [...currentIds, placeId],
        };
      });
    }
    remove(index);
  };

  const onSubmit = async (values: OrgFormValues) => {
    setFormError('');

    if (isEditing) {
      if (!loadedEditOrg) return;

      const payload: UpdateOrganizationPayload = {};
      const trimmedName = values.name.trim();
      if (trimmedName !== loadedEditOrg.name) {
        payload.name = trimmedName;
      }

      const existingMap = new Map((loadedEditOrg.places ?? []).map((p) => [p.id, p]));
      const changedOrNewPlaces: UpdateOrganizationPlacePayload[] = [];

      for (const row of values.places) {
        if (!row.placeId) {
          changedOrNewPlaces.push({
            name: row.name.trim(),
            type: row.type,
            address: row.address.trim() || null,
            city: row.city.trim() || null,
          });
          continue;
        }

        const orig = existingMap.get(row.placeId);
        if (!orig) continue;

        const patch: UpdateOrganizationPlacePayload = { id: row.placeId };
        let modified = false;

        if (row.name.trim() !== orig.name) {
          patch.name = row.name.trim();
          modified = true;
        }
        if (row.type !== orig.type) {
          patch.type = row.type;
          modified = true;
        }
        const nextAddress = row.address.trim() || null;
        if (nextAddress !== (orig.address ?? null)) {
          patch.address = nextAddress;
          modified = true;
        }
        const nextCity = row.city.trim() || null;
        if (nextCity !== (orig.city ?? null)) {
          patch.city = nextCity;
          modified = true;
        }
        if (row.isActive !== orig.isActive) {
          patch.isActive = row.isActive;
          modified = true;
        }

        if (modified) {
          changedOrNewPlaces.push(patch);
        }
      }

      if (changedOrNewPlaces.length > 0) {
        payload.places = changedOrNewPlaces;
      }
      if (removedPlaceIds.length > 0) {
        payload.removePlaceIds = removedPlaceIds;
      }

      if (
        payload.name === undefined &&
        payload.places === undefined &&
        payload.removePlaceIds === undefined
      ) {
        toast.info('No changes to save.');
        return;
      }

      setPendingEdit({
        id: loadedEditOrg.id,
        name: trimmedName,
        payload,
      });
      return;
    }

    if (createOrg.isPending) return;
    try {
      await createOrg.mutateAsync({
        name: values.name.trim(),
        places:
          values.places.length > 0
            ? values.places.map((p) => ({
                name: p.name.trim(),
                type: p.type,
                address: p.address.trim() || null,
                city: p.city.trim() || null,
                isActive: true,
              }))
            : undefined,
      });
      closeFormModal();
      setSuccessInfo({
        title: 'Organization Created',
        message: `"${values.name.trim()}" has been created successfully.`,
      });
    } catch (err) {
      const msg = getOrganizationErrorMessage(err, 'Failed to create organization.');
      setFormError(msg);
      toast.error(msg);
    }
  };

  const confirmEdit = async () => {
    if (!pendingEdit || updateOrg.isPending) return;
    try {
      await updateOrg.mutateAsync({
        id: pendingEdit.id,
        payload: pendingEdit.payload,
      });
      const updatedName = pendingEdit.name;
      closeFormModal();
      setSuccessInfo({
        title: 'Organization Updated',
        message: `"${updatedName}" has been updated successfully.`,
      });
    } catch (err) {
      const msg = getOrganizationErrorMessage(err, 'Failed to update organization.');
      const attemptedRemovals = pendingEdit.payload.removePlaceIds?.map(String) ?? [];
      if (attemptedRemovals.length > 0 && loadedEditOrg?.places) {
        const presentIds = new Set(
          (watchedPlaces ?? []).map((p) => p.placeId).filter((id): id is string => Boolean(id))
        );
        for (const place of loadedEditOrg.places) {
          if (attemptedRemovals.includes(place.id) && !presentIds.has(place.id)) {
            append({
              placeId: place.id,
              name: place.name,
              type: place.type,
              address: place.address ?? '',
              city: place.city ?? '',
              isActive: place.isActive,
              activeDevices: place.activeDevices,
            });
          }
        }
        setRemovedState({ orgId: activeEditingOrgId, ids: [] });
      }
      setPendingEdit(null);
      setFormError(msg);
      toast.error(msg);
    }
  };

  const confirmToggleStatus = async () => {
    if (!togglingOrg || updateOrgStatus.isPending) return;
    const nextIsActive = togglingOrg.status !== 'Active';
    const nextStatus: EntityStatus = nextIsActive ? 'Active' : 'Inactive';
    try {
      await updateOrgStatus.mutateAsync({ id: togglingOrg.id, isActive: nextIsActive });
      const orgName = togglingOrg.name;
      setTogglingOrg(null);
      setSuccessInfo({
        title: 'Status Updated',
        message: `"${orgName}" is now ${nextStatus}.`,
      });
    } catch (err) {
      setTogglingOrg(null);
      toast.error(getOrganizationErrorMessage(err, 'Unable to update organization status.'));
    }
  };

  const confirmDeleteOrg = async () => {
    if (!deletingOrg || deleteOrg.isPending) return;
    try {
      await deleteOrg.mutateAsync(deletingOrg.id);
      const orgName = deletingOrg.name;
      setDeletingOrg(null);
      setSuccessInfo({
        title: 'Organization Deleted',
        message: `"${orgName}" has been deleted permanently.`,
      });
    } catch (err) {
      setDeletingOrg(null);
      toast.error(getOrganizationErrorMessage(err, 'Unable to delete organization.'));
    }
  };

  const columns: ColumnDef<Organization>[] = [
    {
      key: 'name',
      header: 'Organization',
      render: (org) => (
        <div className="flex items-center gap-2.5">
          <div>
            <p className="font-semibold text-slate-900">{org.name}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'placesCount',
      header: 'Locations',
      render: (org) => {
        const count = org.placesCount ?? org.places?.length ?? 0;
        return (
          <span className="inline-flex items-center gap-1 text-[15px] font-medium text-slate-700">
            {count} {count === 1 ? 'Location' : 'Locations'}
          </span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (org) => <StatusBadge status={org.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (org) => <span className="text-[14px] text-slate-600">{formatDate(org.createdAt)}</span>,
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
            onClick={() => navigate(detailsRoute(org.id))}
          >
            <Eye className="h-4 w-4" />
          </Button>
          {isSuperAdmin && (
            <>
              <Button variant="ghost" size="icon" title="Edit" onClick={() => openEditModal(org)}>
                <Edit className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title={org.status === 'Active' ? 'Deactivate' : 'Activate'}
                disabled={updateOrgStatus.isPending}
                onClick={() => setTogglingOrg(org)}
              >
                <Power className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="text-red-600 hover:bg-red-50 hover:text-red-700"
                title="Delete organization"
                aria-label={`Delete ${org.name}`}
                disabled={deleteOrg.isPending}
                onClick={() => setDeletingOrg(org)}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  const modalOpen = isSuperAdmin && (createOpen || isEditing);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization Management"
        breadcrumbs={[
          { label: 'Dashboard', to: dashboardRoute },
          { label: 'Organizations' },
        ]}
        actions={
          isSuperAdmin ? (
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" />
              Add Organization
            </Button>
          ) : undefined
        }
      />

      {/* Summary StatCards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <StatCard
          title="Total Organizations"
          value={totalOrganizations}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Inactive Organizations"
          value={inactiveOrganizations}
          icon={<MapPin className="h-5 w-5" />}
          accentColor="warning"
        />
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search organizations by name..."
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
            { label: 'Active', value: 'active' },
            { label: 'Inactive', value: 'inactive' },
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
        errorMessage={getOrganizationErrorMessage(error, 'Unable to load organizations.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        emptyTitle={
          debouncedSearch ? 'No organizations match your search' : 'No organizations found'
        }
        onRowClick={(o) => navigate(detailsRoute(o.id))}
      />

      {/* Create / Edit Organization & Locations Modal */}
      <Dialog open={modalOpen} onOpenChange={(open) => !open && closeFormModal()}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{isEditing ? 'Edit Organization' : 'Add Organization'}</DialogTitle>
          </DialogHeader>

          {isEditing && editingOrgQuery.isLoading ? (
            <LoadingSkeleton rows={4} />
          ) : isEditing && (editingOrgQuery.isError || !loadedEditOrg) ? (
            <ErrorState
              message={getOrganizationErrorMessage(
                editingOrgQuery.error,
                'Unable to load organization details.'
              )}
              onRetry={() => void editingOrgQuery.refetch()}
            />
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} autoComplete="off" className="space-y-4">
              <div className="collapse-panel" data-open={Boolean(formError)}>
                <div className="collapse-panel-inner">
                  {formError && (
                    <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-[14px] font-medium text-red-700">
                      {formError}
                    </div>
                  )}
                </div>
              </div>

              <div className="space-y-1">
                <div className="space-y-2">
                  <Label htmlFor="org-name" required={!isEditing}>Organization Name</Label>
                  <Input
                    id="org-name"
                    placeholder="e.g. Central Mall"
                    {...register('name')}
                  />
                </div>
                {errors.name && <p className="text-[13px] font-medium text-red-600">{errors.name.message}</p>}
              </div>

              <div className="space-y-4 border-t border-[#E2E8F0] pt-4">
                <div className="flex items-center justify-between gap-3">
                  <Label>Locations</Label>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={isEditingInactiveOrg || fields.length >= 200}
                    title={
                      isEditingInactiveOrg
                        ? 'Cannot add locations to a deactivated organization'
                        : undefined
                    }
                    onClick={() =>
                      append({
                        name: '',
                        type: 'LIFT',
                        address: '',
                        city: '',
                        isActive: true,
                      })
                    }
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add Location
                  </Button>
                </div>

                <div className="collapse-panel" data-open={isEditingInactiveOrg}>
                  <div className="collapse-panel-inner">
                    <p className="text-[13px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2">
                      This organization is deactivated. You can update existing details, but new
                      locations cannot be added until it is reactivated.
                    </p>
                  </div>
                </div>

                {fields.length === 0 ? (
                  <p className="rounded-[8px] border border-dashed border-[#CBD5E1] px-3 py-4 text-center text-[14px] font-medium text-slate-600">
                    No locations added yet. Click &quot;Add Location&quot; to add one.
                  </p>
                ) : (
                  <div className="space-y-3 max-h-[320px] overflow-y-auto pr-1">
                    {fields.map((field, index) => {
                      const rowValue = watchedPlaces?.[index];
                      const isExistingPlace = Boolean(rowValue?.placeId);
                      const hasActiveDevices = (rowValue?.activeDevices ?? 0) > 0;
                      const rowErrors = errors.places?.[index];

                      return (
                        <div
                          key={field.id}
                          className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 space-y-4 animate-card-enter"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[15px] font-bold text-slate-800">
                              Location {index + 1}
                            </span>
                            <div className="flex items-center gap-3">
                              {isExistingPlace && (
                                <div className="flex items-center gap-2">
                                  <span className="text-[14px] font-medium text-slate-700">Active</span>
                                  <Switch
                                    checked={Boolean(rowValue?.isActive)}
                                    disabled={hasActiveDevices}
                                    onCheckedChange={(checked) =>
                                      setValue(`places.${index}.isActive`, checked, {
                                        shouldDirty: true,
                                      })
                                    }
                                    aria-label={`Toggle active state for location ${index + 1}`}
                                  />
                                </div>
                              )}
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className={
                                  isExistingPlace && hasActiveDevices
                                    ? 'h-7 w-7 text-amber-600 hover:bg-amber-50 hover:text-amber-700'
                                    : 'h-7 w-7 text-red-600 hover:bg-red-50 hover:text-red-700'
                                }
                                title={
                                  isExistingPlace && hasActiveDevices
                                    ? 'Return the assigned device(s) before deleting this location'
                                    : 'Delete location'
                                }
                                aria-label={`Delete location ${index + 1}`}
                                onClick={() => {
                                  const displayName =
                                    rowValue?.name?.trim() || `Location ${index + 1}`;
                                  if (isExistingPlace && hasActiveDevices) {
                                    setBlockedPlaceRemoval({
                                      name: displayName,
                                      activeDevices: rowValue?.activeDevices ?? 1,
                                    });
                                  } else {
                                    setPendingPlaceRemoval({
                                      index,
                                      placeId: rowValue?.placeId,
                                      name: displayName,
                                    });
                                  }
                                }}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1">
                              <div className="space-y-2">
                                <Label className="text-[14px]" required={!isEditing}>Location Name</Label>
                                <Input
                                  placeholder="e.g. Atrium Lift 1"
                                  {...register(`places.${index}.name`)}
                                />
                              </div>
                              {rowErrors?.name && (
                                <p className="text-[13px] font-medium text-red-600">{rowErrors.name.message}</p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="space-y-2">
                                <Label className="text-[14px]" required={!isEditing}>Type</Label>
                                <Select
                                  disabled={hasActiveDevices}
                                  options={[
                                    { label: 'Lift', value: 'LIFT' },
                                    { label: 'Escalator', value: 'ESCALATOR' },
                                  ]}
                                  {...register(`places.${index}.type`)}
                                />
                              </div>
                              {rowErrors?.type && (
                                <p className="text-[13px] font-medium text-red-600">{rowErrors.type.message}</p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <div className="space-y-1">
                              <div className="space-y-2">
                                <Label className="text-[14px]">Address</Label>
                                <Input
                                  placeholder="e.g. Main Concourse"
                                  {...register(`places.${index}.address`)}
                                />
                              </div>
                              {rowErrors?.address && (
                                <p className="text-[13px] font-medium text-red-600">{rowErrors.address.message}</p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <div className="space-y-2">
                                <Label className="text-[14px]">City</Label>
                                <Input
                                  placeholder="e.g. Metropolis"
                                  {...register(`places.${index}.city`)}
                                />
                              </div>
                              {rowErrors?.city && (
                                <p className="text-[13px] font-medium text-red-600">{rowErrors.city.message}</p>
                              )}
                            </div>
                          </div>

                          {hasActiveDevices && (
                            <p className="text-[13px] font-medium text-amber-800">
                              A device is currently assigned ({rowValue?.activeDevices} active).
                              Return the device first before deleting or deactivating this location.
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <DialogFooter>
                <Button type="button" variant="outline" onClick={closeFormModal}>
                  Cancel
                </Button>
                <Button type="submit" disabled={createOrg.isPending || updateOrg.isPending}>
                  {isEditing
                    ? updateOrg.isPending
                      ? 'Saving...'
                      : 'Save Changes'
                    : createOrg.isPending
                    ? 'Creating...'
                    : 'Create Organization'}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={Boolean(pendingEdit)}
        onOpenChange={(open) => !open && setPendingEdit(null)}
        title="Confirm Organization Update"
        description={
          pendingEdit?.payload.removePlaceIds?.length
            ? `Save changes to "${pendingEdit.name}" and permanently remove ${pendingEdit.payload.removePlaceIds.length} unused location(s)?`
            : `Are you sure you want to save changes to "${pendingEdit?.name}"?`
        }
        confirmLabel="Save Changes"
        variant="warning"
        isLoading={updateOrg.isPending}
        onConfirm={confirmEdit}
      />

      <ConfirmDialog
        open={Boolean(togglingOrg)}
        onOpenChange={(open) => !open && setTogglingOrg(null)}
        title="Confirm Status Change"
        description={
          togglingOrg?.status === 'Active'
            ? `Are you sure you want to deactivate "${togglingOrg?.name}"? Users of this organization will not be able to sign in.`
            : `Are you sure you want to activate "${togglingOrg?.name}"?`
        }
        confirmLabel={togglingOrg?.status === 'Active' ? 'Deactivate' : 'Activate'}
        variant="warning"
        isLoading={updateOrgStatus.isPending}
        onConfirm={confirmToggleStatus}
      />

      <ConfirmDialog
        open={Boolean(deletingOrg)}
        onOpenChange={(open) => !open && setDeletingOrg(null)}
        title="Delete Organization"
        description={`Permanently delete "${deletingOrg?.name}" and any unused locations? This cannot be undone.`}
        confirmLabel="Delete"
        variant="destructive"
        isLoading={deleteOrg.isPending}
        onConfirm={confirmDeleteOrg}
      />

      <ConfirmDialog
        open={Boolean(pendingPlaceRemoval)}
        onOpenChange={(open) => !open && setPendingPlaceRemoval(null)}
        title="Delete Location"
        description={
          pendingPlaceRemoval?.placeId
            ? `Are you sure you want to delete "${pendingPlaceRemoval.name}"? This will be permanently deleted when you save changes.`
            : `Are you sure you want to delete "${pendingPlaceRemoval?.name}"?`
        }
        confirmLabel="Delete"
        variant="destructive"
        onConfirm={() => {
          if (pendingPlaceRemoval) {
            handleRemovePlaceRow(pendingPlaceRemoval.index, pendingPlaceRemoval.placeId);
          }
          setPendingPlaceRemoval(null);
        }}
      />

      <ConfirmDialog
        open={Boolean(blockedPlaceRemoval)}
        onOpenChange={(open) => !open && setBlockedPlaceRemoval(null)}
        title="Cannot Delete Location"
        description={
          blockedPlaceRemoval
            ? `"${blockedPlaceRemoval.name}" currently has ${blockedPlaceRemoval.activeDevices} device${blockedPlaceRemoval.activeDevices === 1 ? '' : 's'} assigned. Return the device${blockedPlaceRemoval.activeDevices === 1 ? '' : 's'} first, then try deleting this location.`
            : ''
        }
        confirmLabel="OK"
        variant="warning"
        onConfirm={() => setBlockedPlaceRemoval(null)}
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
