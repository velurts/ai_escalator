import { useEffect, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { Building2, Edit, Eye, MapPin, Plus, Power, Trash2 } from 'lucide-react';
import { useFieldArray, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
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
import { EquipmentBadge } from '@/modules/shared/components/common/EquipmentBadge';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatCard } from '@/modules/shared/components/common/StatCard';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useCameras } from '@/modules/shared/queries/cameraQueries';
import {
  useCreateOrganization,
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
import type { EntityStatus, EquipmentType, Organization } from '@/modules/shared/types';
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
  const currentUser = useAppSelector((s) => s.auth.user);
  const isSuperAdmin = currentUser?.role === 'Super Admin';

  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 350);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  const [createOpen, setCreateOpen] = useState(defaultOpenAdd && isSuperAdmin);
  const [editingOrgId, setEditingOrgId] = useState<string>('');
  const [formError, setFormError] = useState<string>('');
  const [pendingEdit, setPendingEdit] = useState<{
    id: string;
    name: string;
    payload: UpdateOrganizationPayload;
  } | null>(null);
  const [togglingOrg, setTogglingOrg] = useState<Organization | null>(null);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data, isLoading, isError, error, refetch } = useOrganizations({
    page,
    pageSize: 10,
    search: debouncedSearch,
    status: statusFilter,
    sortBy,
    sortOrder,
  });

  const { data: allOrgsSummary } = useOrganizations({ page: 1, pageSize: 100, status: 'all' });
  const { data: allSitesData } = useSites({ pageSize: 500 });
  const { data: allCamerasData } = useCameras({ pageSize: 500 });
  const editingOrgQuery = useOrganization(editingOrgId);

  const allSites = allSitesData?.items ?? [];
  const allCameras = allCamerasData?.items ?? [];

  const getOrgSiteCount = (org: Organization) =>
    org.placesCount ?? allSites.filter((s) => s.organizationId === org.id).length;

  const getOrgEquipmentTypes = (orgId: string): EquipmentType[] => {
    const types = new Set<EquipmentType>();
    allSites
      .filter((s) => s.organizationId === orgId)
      .forEach((s) => s.equipmentTypes?.forEach((t) => types.add(t)));
    allCameras
      .filter((c) => c.organizationId === orgId && c.equipmentType)
      .forEach((c) => {
        if (c.equipmentType) types.add(c.equipmentType);
      });
    return Array.from(types);
  };

  const totalOrganizations = allOrgsSummary?.total ?? data?.total ?? 0;
  const activeOrganizations = (allOrgsSummary?.items ?? []).filter(
    (o) => o.status === 'Active'
  ).length;
  const inactiveOrganizations = totalOrganizations - activeOrganizations;

  const createOrg = useCreateOrganization();
  const updateOrg = useUpdateOrganization();
  const updateOrgStatus = useUpdateOrganizationStatus();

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
  const isEditing = Boolean(editingOrgId);
  const loadedEditOrg = editingOrgQuery.data;
  const isEditingInactiveOrg = Boolean(isEditing && loadedEditOrg && !loadedEditOrg.isActive);

  useEffect(() => {
    if (editingOrgId && editingOrgQuery.data) {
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
  }, [editingOrgId, editingOrgQuery.data, reset]);

  const openCreateModal = () => {
    setFormError('');
    setEditingOrgId('');
    setPendingEdit(null);
    reset({
      name: '',
      places: [],
    });
    setCreateOpen(true);
  };

  const openEditModal = (org: Organization) => {
    setFormError('');
    setCreateOpen(false);
    setPendingEdit(null);
    reset({
      name: org.name,
      places: [],
    });
    setEditingOrgId(org.id);
  };

  const closeFormModal = () => {
    setCreateOpen(false);
    setEditingOrgId('');
    setPendingEdit(null);
    setFormError('');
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

      if (payload.name === undefined && payload.places === undefined) {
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

  const handleSort = (key: string) => {
    if (sortBy === key) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortBy(key);
      setSortOrder('asc');
    }
  };

  const columns: ColumnDef<Organization>[] = [
    {
      key: 'name',
      header: 'Organization',
      sortable: true,
      render: (org) => (
        <div className="flex items-center gap-2.5">
          <div>
            <p className="font-semibold text-slate-900">{org.name}</p>
            {/* <p className="text-xs text-slate-500">ID: {org.id}</p> */}
          </div>
        </div>
      ),
    },
    {
      key: 'placesCount',
      header: 'Active Locations',
      render: (org) => {
        const count = getOrgSiteCount(org);
        return (
          <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-700">
            {count} {count === 1 ? 'Location' : 'Locations'}
          </span>
        );
      },
    },
    {
      key: 'equipment',
      header: 'Equipment',
      render: (org) => {
        const eqTypes = getOrgEquipmentTypes(org.id);
        return eqTypes.length > 0 ? (
          <EquipmentBadge equipmentTypes={eqTypes} />
        ) : (
          <span className="text-xs text-slate-400">—</span>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      sortable: true,
      render: (org) => <StatusBadge status={org.status} />,
    },
    {
      key: 'createdAt',
      header: 'Created',
      sortable: true,
      render: (org) => <span className="text-xs text-slate-500">{formatDate(org.createdAt)}</span>,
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
            onClick={() => navigate(ROUTES.SUPER_ADMIN.ORGANIZATION_DETAILS(org.id))}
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
            </>
          )}
        </div>
      ),
    },
  ];

  const modalOpen = createOpen || isEditing;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Organization Management"
        description="Create, edit, and manage customer organizations and their locations."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.SUPER_ADMIN.DASHBOARD },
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
          subtitle={`${activeOrganizations} active`}
          icon={<Building2 className="h-5 w-5" />}
          accentColor="primary"
        />
        <StatCard
          title="Inactive Organizations"
          value={inactiveOrganizations}
          subtitle="Deactivated accounts"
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
        sortBy={sortBy}
        sortOrder={sortOrder}
        onSort={handleSort}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        emptyTitle={
          debouncedSearch ? 'No organizations match your search' : 'No organizations found'
        }
        onRowClick={(o) => navigate(ROUTES.SUPER_ADMIN.ORGANIZATION_DETAILS(o.id))}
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
              {formError && (
                <div className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </div>
              )}

              <div className="space-y-1.5">
                <Label htmlFor="org-name">Organization Name</Label>
                <Input
                  id="org-name"
                  placeholder="e.g. Central Mall"
                  {...register('name')}
                />
                {errors.name && <p className="text-xs text-red-600">{errors.name.message}</p>}
              </div>

              <div className="space-y-3 border-t border-[#E2E8F0] pt-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <Label>Locations</Label>
                    <p className="text-xs text-slate-500">
                      Each location represents one Lift or Escalator unit.
                    </p>
                  </div>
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

                {isEditingInactiveOrg && (
                  <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-[8px] px-2.5 py-1.5">
                    This organization is deactivated. You can update existing details, but new
                    locations cannot be added until it is reactivated.
                  </p>
                )}

                {fields.length === 0 ? (
                  <p className="rounded-[8px] border border-dashed border-[#E2E8F0] px-3 py-4 text-center text-xs text-slate-400">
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
                          className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-semibold text-slate-700">
                              Location #{index + 1}
                              {isExistingPlace ? '' : ' (New)'}
                            </span>
                            <div className="flex items-center gap-3">
                              {isExistingPlace ? (
                                <div className="flex items-center gap-2">
                                  <span className="text-xs text-slate-600">Active</span>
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
                              ) : (
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  className="h-7 w-7 text-red-600 hover:bg-red-50 hover:text-red-700"
                                  title="Remove location"
                                  onClick={() => remove(index)}
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Location Name</Label>
                              <Input
                                placeholder="e.g. Atrium Lift 1"
                                {...register(`places.${index}.name`)}
                              />
                              {rowErrors?.name && (
                                <p className="text-xs text-red-600">{rowErrors.name.message}</p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">Type</Label>
                              <Select
                                disabled={hasActiveDevices}
                                options={[
                                  { label: 'Lift', value: 'LIFT' },
                                  { label: 'Escalator', value: 'ESCALATOR' },
                                ]}
                                {...register(`places.${index}.type`)}
                              />
                              {rowErrors?.type && (
                                <p className="text-xs text-red-600">{rowErrors.type.message}</p>
                              )}
                            </div>
                          </div>

                          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                            <div className="space-y-1">
                              <Label className="text-xs">Address (optional)</Label>
                              <Input
                                placeholder="e.g. Main Concourse"
                                {...register(`places.${index}.address`)}
                              />
                              {rowErrors?.address && (
                                <p className="text-xs text-red-600">{rowErrors.address.message}</p>
                              )}
                            </div>

                            <div className="space-y-1">
                              <Label className="text-xs">City (optional)</Label>
                              <Input
                                placeholder="e.g. Metropolis"
                                {...register(`places.${index}.city`)}
                              />
                              {rowErrors?.city && (
                                <p className="text-xs text-red-600">{rowErrors.city.message}</p>
                              )}
                            </div>
                          </div>

                          {hasActiveDevices && (
                            <p className="text-[11px] text-amber-700">
                              Type and Active status are locked while a device is currently assigned
                              ({rowValue?.activeDevices} active).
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
        description={`Are you sure you want to save changes to "${pendingEdit?.name}"?`}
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

      <SuccessDialog
        open={Boolean(successInfo)}
        onOpenChange={(open) => !open && setSuccessInfo(null)}
        title={successInfo?.title}
        message={successInfo?.message ?? ''}
      />
    </div>
  );
}
