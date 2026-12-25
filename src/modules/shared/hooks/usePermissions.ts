import { useCallback } from 'react';
import { useAppSelector } from '@/redux/hooks';
import type { UserRoleName } from '@/modules/shared/types';

export function usePermissions() {
  const role = useAppSelector((s) => s.auth.role);

  const hasRole = useCallback(
    (allowedRoles: UserRoleName[]) => (role ? allowedRoles.includes(role) : false),
    [role]
  );

  return {
    role,
    hasRole,
  };
}
