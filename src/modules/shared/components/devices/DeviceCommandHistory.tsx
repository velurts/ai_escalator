import { useState } from 'react';
import { format } from 'date-fns';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import {
  COMMAND_STATUSES,
  COMMAND_STATUS_STYLES,
  COMMAND_STEPS,
  COMMAND_TYPES,
  COMMAND_TYPE_LABELS,
  getCommandStepIndex,
} from '@/modules/shared/constants/alerts';
import { useDeviceCommands } from '@/modules/shared/queries/deviceCommandQueries';
import type { CommandStatus, CommandType, DeviceCommand } from '@/modules/shared/types';

export function CommandStatusBadge({ status }: { status: CommandStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-bold whitespace-nowrap ${
        COMMAND_STATUS_STYLES[status] ?? 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status}
    </span>
  );
}

export function CommandStepIndicator({
  status,
  step,
}: {
  status: CommandStatus;
  step: string | null;
}) {
  const currentIdx = getCommandStepIndex(status);
  const isErrorFinal =
    status === 'REJECTED' ||
    status === 'FAILED' ||
    status === 'TIMEOUT' ||
    status === 'EXPIRED';

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        {COMMAND_STEPS.map((label, idx) => {
          const done = idx < currentIdx || (idx === 4 && status === 'SUCCESS');
          const active = idx === currentIdx;
          const color =
            active && isErrorFinal
              ? 'border-red-300 bg-red-50 text-red-700'
              : done || active
              ? 'border-[#123B32] bg-emerald-50 text-[#123B32]'
              : 'border-slate-200 bg-slate-50 text-slate-400';

          return (
            <div key={label} className="flex items-center gap-2">
              <span className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${color}`}>
                {label}
              </span>
              {idx < COMMAND_STEPS.length - 1 && (
                <span className="h-px w-4 bg-slate-200" aria-hidden="true" />
              )}
            </div>
          );
        })}
      </div>
      {step && <p className="text-xs font-medium text-slate-600">Step: {step}</p>}
    </div>
  );
}

export function DeviceCommandHistory({ deviceId }: { deviceId: string }) {
  const [historyPage, setHistoryPage] = useState(1);
  const [historyCommand, setHistoryCommand] = useState<CommandType | 'ALL'>('ALL');
  const [historyStatus, setHistoryStatus] = useState<CommandStatus | 'ALL'>('ALL');

  const historyQuery = useDeviceCommands(deviceId, {
    page: historyPage,
    limit: 10,
    ...(historyCommand !== 'ALL' ? { command: historyCommand } : {}),
    ...(historyStatus !== 'ALL' ? { status: historyStatus } : {}),
  });

  const historyColumns: ColumnDef<DeviceCommand>[] = [
    {
      key: 'command',
      header: 'Command',
      render: (c) => (
        <span className="text-[15px] font-medium text-slate-900">
          {COMMAND_TYPE_LABELS[c.command] ?? c.command}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (c) => <CommandStatusBadge status={c.status} />,
    },
    {
      key: 'requestedAt',
      header: 'Requested',
      render: (c) => (
        <span className="text-[14px] text-slate-600 whitespace-nowrap">
          {format(new Date(c.requestedAt), 'dd MMM yyyy, HH:mm:ss')}
        </span>
      ),
    },
    {
      key: 'completedAt',
      header: 'Completed',
      render: (c) => (
        <span className="text-[14px] text-slate-600 whitespace-nowrap">
          {c.completedAt ? format(new Date(c.completedAt), 'dd MMM yyyy, HH:mm:ss') : '—'}
        </span>
      ),
    },
    {
      key: 'errorCode',
      header: 'Error Code',
      render: (c) => (
        <span className="font-mono text-[14px] text-slate-700">{c.errorCode || '—'}</span>
      ),
    },
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-slate-900">Command History</h3>
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            value={historyCommand}
            onChange={(v) => {
              setHistoryCommand(v as CommandType | 'ALL');
              setHistoryPage(1);
            }}
            allLabel="All Commands"
            options={COMMAND_TYPES.map((t) => ({ label: COMMAND_TYPE_LABELS[t], value: t }))}
            className="w-40"
          />
          <FilterDropdown
            value={historyStatus}
            onChange={(v) => {
              setHistoryStatus(v as CommandStatus | 'ALL');
              setHistoryPage(1);
            }}
            allLabel="All Statuses"
            options={COMMAND_STATUSES.map((s) => ({ label: s, value: s }))}
            className="w-40"
          />
        </div>
      </div>

      <DataTable
        data={historyQuery.data?.items ?? []}
        columns={historyColumns}
        keyExtractor={(c) => c.id}
        isLoading={historyQuery.isLoading}
        isError={historyQuery.isError}
        errorMessage="Unable to load command history."
        onRetry={() => void historyQuery.refetch()}
        page={historyQuery.data?.page ?? historyPage}
        pageSize={historyQuery.data?.pageSize ?? 10}
        total={historyQuery.data?.total ?? 0}
        totalPages={Math.max(1, historyQuery.data?.totalPages ?? 1)}
        onPageChange={setHistoryPage}
        emptyTitle="No commands recorded"
      />
    </div>
  );
}
