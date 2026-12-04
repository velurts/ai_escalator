import { useCallback, useMemo } from 'react';
import { useAppSelector } from '@/redux/hooks';
import type { UserRoleName } from '@/modules/shared/types';

export function usePermissions() {
  const user = useAppSelector((s) => s.auth.user);
  const role = useAppSelector((s) => s.auth.role);

  const permissions = useMemo(() => user?.permissions ?? [], [user?.permissions]);

  const hasPermission = useCallback(
    (permission: string) => permissions.includes(permission),
    [permissions]
  );

  const hasAllPermissions = useCallback(
    (required: string[]) => required.every((perm) => permissions.includes(perm)),
    [permissions]
  );

  const hasAnyPermission = useCallback(
    (required: string[]) => required.some((perm) => permissions.includes(perm)),
    [permissions]
  );

  const hasRole = useCallback(
    (allowedRoles: UserRoleName[]) => (role ? allowedRoles.includes(role) : false),
    [role]
  );

  return {
    role,
    permissions,
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    hasRole,
  };
}
