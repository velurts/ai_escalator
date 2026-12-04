import { useCallback, useMemo } from 'react';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useAppDispatch, useAppSelector } from '@/redux/hooks';
import {
  setCurrentOrganizationId,
  setCurrentSiteId,
  setSelectedEquipmentType,
} from '@/redux/slices/appSlice';
import type { EquipmentType, EquipmentTypeFilter } from '@/modules/shared/types';

export function useEquipmentContext(isAdmin = true) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((s) => s.auth.user);
  const currentOrganizationId = useAppSelector((s) => s.app.currentOrganizationId);
  const currentSiteId = useAppSelector((s) => s.app.currentSiteId);
  const selectedEquipmentType = useAppSelector((s) => s.app.selectedEquipmentType);

  const effectiveOrganizationId = isAdmin
    ? currentOrganizationId
    : user?.organizationId ?? 'ALL';

  const { data: sitesData } = useSites({
    organizationId: effectiveOrganizationId === 'ALL' ? undefined : effectiveOrganizationId,
    pageSize: 100,
  });

  const availableSites = useMemo(() => {
    const list = sitesData?.items ?? [];
    if (isAdmin || !user?.assignedSiteIds.length) return list;
    return list.filter((s) => user.assignedSiteIds.includes(s.id));
  }, [sitesData?.items, isAdmin, user]);

  const selectedSite = useMemo(
    () => availableSites.find((s) => s.id === currentSiteId) ?? null,
    [availableSites, currentSiteId]
  );

  const siteEquipmentTypes: EquipmentType[] = useMemo(
    () => selectedSite?.equipmentTypes ?? ['LIFT', 'ESCALATOR'],
    [selectedSite]
  );

  const supportsLift = siteEquipmentTypes.includes('LIFT');
  const supportsEscalator = siteEquipmentTypes.includes('ESCALATOR');

  const setOrganization = useCallback(
    (orgId: string) => dispatch(setCurrentOrganizationId(orgId)),
    [dispatch]
  );

  const setSite = useCallback(
    (siteId: string) => {
      dispatch(setCurrentSiteId(siteId));
      if (siteId !== 'ALL') {
        const site = availableSites.find((s) => s.id === siteId);
        if (site?.equipmentTypes.length === 1) {
          dispatch(setSelectedEquipmentType(site.equipmentTypes[0]));
        } else {
          dispatch(setSelectedEquipmentType('ALL'));
        }
      }
    },
    [dispatch, availableSites]
  );

  const setEquipmentType = useCallback(
    (eqType: EquipmentTypeFilter) => dispatch(setSelectedEquipmentType(eqType)),
    [dispatch]
  );

  return {
    effectiveOrganizationId,
    currentSiteId,
    selectedSite,
    availableSites,
    siteEquipmentTypes,
    supportsLift,
    supportsEscalator,
    selectedEquipmentType,
    setOrganization,
    setSite,
    setEquipmentType,
  };
}
