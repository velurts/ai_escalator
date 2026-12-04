import { useState } from 'react';
import { DataTable, type ColumnDef } from '@/components/common/DataTable';
import { PageHeader } from '@/components/common/PageHeader';
import { SearchInput } from '@/components/common/SearchInput';
import { ROUTES } from '@/config/routes';
import { useAuditLogs } from '@/queries/systemQueries';
import type { AuditLogEntry } from '@/types';
import { getReadableErrorMessage } from '@/utils/errorHandler';
import { formatDateTime } from '@/utils/formatters';

export function AuditLogsPage() {
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const { data, isLoading, isError, error, refetch } = useAuditLogs({
    page,
    pageSize: 10,
    search,
  });

  const columns: ColumnDef<AuditLogEntry>[] = [
    {
      key: 'timestamp',
      header: 'Timestamp',
      render: (l) => <span className="text-xs text-slate-500">{formatDateTime(l.timestamp)}</span>,
    },
    {
      key: 'actorName',
      header: 'Actor',
      render: (l) => (
        <div>
          <p className="text-sm font-medium text-slate-900">{l.actorName}</p>
          <p className="text-xs text-slate-500">{l.actorRole}</p>
        </div>
      ),
    },
    {
      key: 'action',
      header: 'Action',
      render: (l) => (
        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-medium text-slate-800">
          {l.action}
        </span>
      ),
    },
    {
      key: 'details',
      header: 'Details',
      render: (l) => <span className="text-xs text-slate-700">{l.details}</span>,
    },
    {
      key: 'ipAddress',
      header: 'IP Address',
      render: (l) => <span className="font-mono text-xs text-slate-500">{l.ipAddress}</span>,
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Audit Logs"
        description="Immutable activity trail of administrative and operational actions."
        breadcrumbs={[{ label: 'Dashboard', to: ROUTES.ADMIN.DASHBOARD }, { label: 'Audit Logs' }]}
      />

      <SearchInput
        value={search}
        onChange={(v) => {
          setSearch(v);
          setPage(1);
        }}
        placeholder="Search by actor, action, or details..."
        className="max-w-sm"
      />

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(l) => l.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load audit logs.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
      />
    </div>
  );
}
