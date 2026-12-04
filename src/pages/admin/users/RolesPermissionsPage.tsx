import { Shield } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { ErrorState } from '@/components/common/ErrorState';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { PageHeader } from '@/components/common/PageHeader';
import { ROUTES } from '@/config/routes';
import { useRoles } from '@/queries/userQueries';
import { getReadableErrorMessage } from '@/utils/errorHandler';

export function RolesPermissionsPage() {
  const { data: roles = [], isLoading, isError, error, refetch } = useRoles();

  if (isLoading) return <LoadingSkeleton rows={5} />;
  if (isError) {
    return (
      <ErrorState
        message={getReadableErrorMessage(error, 'Unable to load roles and permissions.')}
        onRetry={() => void refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Roles & Permissions"
        description="Role-based access matrix. Backend permissions remain the authoritative security layer."
        breadcrumbs={[
          { label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD },
          { label: 'Users', to: ROUTES.ADMIN.USERS },
          { label: 'Roles & Permissions' },
        ]}
      />

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {roles.map((role) => (
          <Card key={role.id}>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Shield className="h-4 w-4 text-[#123B32]" />
                  <CardTitle>{role.name}</CardTitle>
                </div>
                <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-600">
                  {role.permissions.length} permissions
                </span>
              </div>
              <CardDescription>{role.description}</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="flex flex-wrap gap-1.5">
                {role.permissions.map((perm) => (
                  <span
                    key={perm}
                    className="rounded-[6px] border border-[#E2E8F0] bg-slate-50 px-2 py-1 font-mono text-[11px] text-slate-700"
                  >
                    {perm}
                  </span>
                ))}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
