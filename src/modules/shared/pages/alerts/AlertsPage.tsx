import { useState } from 'react';
import { CheckCircle2, Eye, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { Label } from '@/modules/shared/components/ui/label';
import { Select } from '@/modules/shared/components/ui/select';
import { Textarea } from '@/modules/shared/components/ui/textarea';
import { ConfirmDialog } from '@/modules/shared/components/common/ConfirmDialog';
import { DataTable, type ColumnDef } from '@/modules/shared/components/common/DataTable';
import { FilterDropdown } from '@/modules/shared/components/common/FilterDropdown';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { SuccessDialog } from '@/modules/shared/components/common/SuccessDialog';
import { ROUTES } from '@/config/routes';
import { useAlerts, useUpdateAlert } from '@/modules/shared/queries/alertQueries';
import { useSites } from '@/modules/admin/queries/siteQueries';
import { useUsers } from '@/modules/shared/queries/userQueries';
import { useAppSelector } from '@/redux/hooks';
import type { Alert, AlertStatus } from '@/modules/shared/types';
import { getReadableErrorMessage } from '@/modules/shared/utils/errorHandler';
import { formatDateTime } from '@/modules/shared/utils/formatters';

interface AlertsPageProps {
  isAdmin?: boolean;
  defaultStatus?: string;
  title?: string;
}

export function AlertsPage({
  isAdmin = true,
  defaultStatus = 'ALL',
  title = 'Alert Management',
}: AlertsPageProps) {
  const user = useAppSelector((s) => s.auth.user);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState(defaultStatus);
  const [siteFilter, setSiteFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const [selectedAlert, setSelectedAlert] = useState<Alert | null>(null);
  const [actionAlert, setActionAlert] = useState<Alert | null>(null);
  const [nextStatus, setNextStatus] = useState<AlertStatus>('Acknowledged');
  const [assigneeId, setAssigneeId] = useState('');
  const [notes, setNotes] = useState('');
  const [confirmAlertUpdateOpen, setConfirmAlertUpdateOpen] = useState(false);
  const [successInfo, setSuccessInfo] = useState<{ title: string; message: string } | null>(null);

  const { data: sitesData } = useSites({ pageSize: 100 });
  const { data: usersData } = useUsers({ pageSize: 100 });
  const updateAlert = useUpdateAlert();

  const { data, isLoading, isError, error, refetch } = useAlerts({
    page,
    pageSize: 10,
    search,
    organizationId: isAdmin ? undefined : user?.organizationId,
    siteId: siteFilter,
    status: defaultStatus !== 'ALL' ? defaultStatus : statusFilter,
  });

  const sites = sitesData?.items ?? [];
  const users = usersData?.items ?? [];

  const openActionDialog = (alert: Alert, presetStatus: AlertStatus) => {
    setActionAlert(alert);
    setNextStatus(presetStatus);
    setAssigneeId(alert.assignedToUserId ?? users[0]?.id ?? '');
    setNotes('');
  };

  const handleConfirmAction = async () => {
    if (!actionAlert) return;
    const assignedUser = users.find((u) => u.id === assigneeId);
    try {
      await updateAlert.mutateAsync({
        id: actionAlert.id,
        payload: {
          status: nextStatus,
          actorName: user?.fullName ?? 'Operator',
          notes: notes.trim() || undefined,
          assignedToUserId: nextStatus === 'Assigned' ? assigneeId : undefined,
          assignedToName: nextStatus === 'Assigned' ? assignedUser?.fullName : undefined,
        },
      });
      setConfirmAlertUpdateOpen(false);
      setActionAlert(null);
      setSuccessInfo({
        title: 'Alert Updated',
        message: `Alert status has been updated to ${nextStatus}.`,
      });
    } catch (err) {
      toast.error(getReadableErrorMessage(err, 'Unable to update alert status.'));
    }
  };

  const columns: ColumnDef<Alert>[] = [
    {
      key: 'title',
      header: 'Alert',
      render: (a) => (
        <div>
          <p className="font-semibold text-slate-900">{a.title}</p>
          <p className="text-xs text-slate-500">
            {a.eventId} • {a.siteName}
          </p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'assignedToName',
      header: 'Assigned To',
      render: (a) => <span className="text-xs text-slate-700">{a.assignedToName ?? 'Unassigned'}</span>,
    },
    {
      key: 'createdAt',
      header: 'Created',
      render: (a) => <span className="text-xs text-slate-500">{formatDateTime(a.createdAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="ghost" size="icon" title="Details & History" onClick={() => setSelectedAlert(a)}>
            <Eye className="h-4 w-4" />
          </Button>
          {a.status === 'New' && (
            <Button
              variant="outline"
              size="sm"
              className="h-7 text-xs"
              onClick={() => openActionDialog(a, 'Acknowledged')}
            >
              Acknowledge
            </Button>
          )}
          {a.status !== 'Resolved' && a.status !== 'Closed' && (
            <>
              <Button
                variant="ghost"
                size="icon"
                title="Assign"
                onClick={() => openActionDialog(a, 'Assigned')}
              >
                <UserPlus className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                title="Resolve"
                className="text-emerald-700 hover:bg-emerald-50"
                onClick={() => openActionDialog(a, 'Resolved')}
              >
                <CheckCircle2 className="h-4 w-4" />
              </Button>
            </>
          )}
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="Triage, acknowledge, assign, and resolve AI-generated camera alerts."
        breadcrumbs={[
          { label: 'Dashboard', to: isAdmin ? ROUTES.ADMIN.DASHBOARD : ROUTES.USER.DASHBOARD },
          { label: title },
        ]}
      />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Search alerts by title, event ID, or site..."
          className="w-full sm:max-w-sm"
        />
        <div className="flex flex-wrap items-center gap-2">
          <FilterDropdown
            value={siteFilter}
            onChange={(v) => {
              setSiteFilter(v);
              setPage(1);
            }}
            allLabel="All Sites"
            options={sites.map((s) => ({ label: s.name, value: s.id }))}
            className="w-44"
          />
          {defaultStatus === 'ALL' && (
            <FilterDropdown
              value={statusFilter}
              onChange={(v) => {
                setStatusFilter(v);
                setPage(1);
              }}
              allLabel="All Statuses"
              options={[
                { label: 'New', value: 'New' },
                { label: 'Acknowledged', value: 'Acknowledged' },
                { label: 'Assigned', value: 'Assigned' },
                { label: 'In Progress', value: 'In Progress' },
                { label: 'Resolved', value: 'Resolved' },
                { label: 'Closed', value: 'Closed' },
              ]}
              className="w-40"
            />
          )}
        </div>
      </div>

      <DataTable
        data={data?.items ?? []}
        columns={columns}
        keyExtractor={(a) => a.id}
        isLoading={isLoading}
        isError={isError}
        errorMessage={getReadableErrorMessage(error, 'Unable to load alerts.')}
        onRetry={() => void refetch()}
        page={data?.page ?? page}
        pageSize={data?.pageSize ?? 10}
        total={data?.total ?? 0}
        totalPages={data?.totalPages ?? 1}
        onPageChange={setPage}
        onRowClick={(a) => setSelectedAlert(a)}
      />

      {/* Alert Details & Timeline Dialog */}
      <Dialog open={Boolean(selectedAlert)} onOpenChange={(open) => !open && setSelectedAlert(null)}>
        <DialogContent className="max-w-xl">
          <DialogHeader>
            <DialogTitle>{selectedAlert?.title}</DialogTitle>
          </DialogHeader>
          {selectedAlert && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <StatusBadge status={selectedAlert.status} />
                <span className="font-mono text-xs text-slate-500">{selectedAlert.eventId}</span>
              </div>

              {selectedAlert.resolutionNotes && (
                <div className="rounded-[8px] border border-emerald-200 bg-emerald-50/50 p-3 text-xs text-emerald-900">
                  <p className="font-semibold">Resolution Notes</p>
                  <p className="mt-0.5">{selectedAlert.resolutionNotes}</p>
                </div>
              )}

              <div>
                <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Alert Timeline
                </h4>
                <div className="space-y-2.5 border-l-2 border-[#E2E8F0] pl-4">
                  {selectedAlert.history.map((h) => (
                    <div key={h.id} className="text-xs">
                      <p className="font-semibold text-slate-900">{h.action}</p>
                      <p className="text-slate-500">
                        {h.performedBy} • {formatDateTime(h.timestamp)}
                      </p>
                      {h.notes && <p className="mt-0.5 text-slate-700">{h.notes}</p>}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Alert Action Dialog */}
      <Dialog open={Boolean(actionAlert)} onOpenChange={(open) => !open && setActionAlert(null)}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Update Alert Status</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>New Status</Label>
              <Select
                value={nextStatus}
                onChange={(e) => setNextStatus(e.target.value as AlertStatus)}
                options={[
                  { label: 'Acknowledged', value: 'Acknowledged' },
                  { label: 'Assigned', value: 'Assigned' },
                  { label: 'In Progress', value: 'In Progress' },
                  { label: 'Resolved', value: 'Resolved' },
                  { label: 'Closed', value: 'Closed' },
                ]}
              />
            </div>

            {nextStatus === 'Assigned' && (
              <div className="space-y-1.5">
                <Label>Assign To</Label>
                <Select
                  value={assigneeId}
                  onChange={(e) => setAssigneeId(e.target.value)}
                  options={users.map((u) => ({ label: `${u.fullName} (${u.role})`, value: u.id }))}
                />
              </div>
            )}

            <div className="space-y-1.5">
              <Label>Notes / Resolution Summary</Label>
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add operational or resolution notes..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setActionAlert(null)}>
              Cancel
            </Button>
            <Button onClick={() => setConfirmAlertUpdateOpen(true)} disabled={updateAlert.isPending}>
              {updateAlert.isPending ? 'Updating...' : 'Confirm Update'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={confirmAlertUpdateOpen}
        onOpenChange={setConfirmAlertUpdateOpen}
        title="Confirm Alert Update"
        description={`Are you sure you want to update "${actionAlert?.title ?? actionAlert?.eventId}" to "${nextStatus}"?`}
        confirmLabel="Update Status"
        variant="warning"
        isLoading={updateAlert.isPending}
        onConfirm={handleConfirmAction}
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
