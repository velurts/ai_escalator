import { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ChevronDown, ChevronRight, Copy, ImageIcon, VideoIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import {
  AlertLocationCell,
  AlertSeverityBadge,
} from '@/modules/shared/components/alerts/AlertBadges';
import { ALERT_TYPE_LABELS } from '@/modules/shared/constants/alerts';
import { useAlert } from '@/modules/shared/queries/alertQueries';
import { getAlertErrorMessage, getAlertMediaUrl } from '@/modules/shared/services/alertService';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

interface AlertDetailDialogProps {
  alertId: string;
  isSuperAdmin: boolean;
  onClose: () => void;
}

function MediaUnavailableBox() {
  return (
    <div className="flex h-36 items-center justify-center rounded-[10px] border border-dashed border-[#CBD5E1] bg-slate-50 px-4 text-center text-xs text-slate-500">
      Media is not available right now
    </div>
  );
}

export function AlertDetailDialog({
  alertId,
  isSuperAdmin,
  onClose,
}: AlertDetailDialogProps) {
  const open = Boolean(alertId);
  const { data: alert, isLoading, isError, error, refetch } = useAlert(alertId, open);

  const [imgErrorId, setImgErrorId] = useState('');
  const [vidErrorId, setVidErrorId] = useState('');
  const [payloadExpanded, setPayloadExpanded] = useState(false);

  const imageFailed = imgErrorId === alertId;
  const videoFailed = vidErrorId === alertId;

  useEffect(() => {
    if (!isError || !alertId) return;
    const normalized = normalizeApiError(error);
    if (normalized.status === 403 || normalized.status === 404) {
      toast.error(normalized.message || 'Alert not found.');
      onClose();
    }
  }, [isError, error, alertId, onClose]);

  const handleCopyPayload = async () => {
    if (!alert?.rawPayload) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(alert.rawPayload, null, 2));
      toast.success('Payload copied.');
    } catch {
      toast.error('Unable to copy payload.');
    }
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Alert Details</DialogTitle>
        </DialogHeader>

        {isLoading ? (
          <LoadingSkeleton rows={5} />
        ) : isError || !alert ? (
          <ErrorState
            message={getAlertErrorMessage(error, 'Unable to load alert details.')}
            onRetry={() => void refetch()}
          />
        ) : (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <AlertSeverityBadge severity={alert.severity} />
              <span className="rounded-full border border-slate-300 bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-800">
                {ALERT_TYPE_LABELS[alert.type] ?? alert.type}
              </span>
              <span className="text-xs text-slate-500">Scenario {alert.scenario}</span>
            </div>

            <div className="space-y-1">
              <h3
                className="text-base font-semibold text-slate-900 break-words"
                title={alert.title ?? undefined}
              >
                {alert.title || ALERT_TYPE_LABELS[alert.type] || 'Alert'}
              </h3>
              {alert.description && (
                <p className="text-sm text-slate-600 break-words">{alert.description}</p>
              )}
            </div>

            <div className="grid grid-cols-1 gap-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-4 sm:grid-cols-2 text-xs">
              <div>
                <p className="text-slate-500">Occurred At</p>
                <p className="font-medium text-slate-900" title={alert.occurredAt}>
                  {format(new Date(alert.occurredAt), 'dd MMM yyyy, HH:mm:ss')}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Received At</p>
                <p className="font-medium text-slate-900" title={alert.receivedAt}>
                  {format(new Date(alert.receivedAt), 'dd MMM yyyy, HH:mm:ss')}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Organization</p>
                <p className="font-medium text-slate-900">{alert.org?.name || '—'}</p>
              </div>
              <div>
                <p className="text-slate-500">Location</p>
                <div className="mt-0.5">
                  <AlertLocationCell name={alert.place?.name} type={alert.place?.type} />
                </div>
              </div>
              <div>
                <p className="text-slate-500">Device</p>
                <p className="font-medium text-slate-900">
                  {alert.device?.name ? `${alert.device.name} · ` : ''}
                  <span className="font-mono">{alert.device?.serialNo || '—'}</span>
                </p>
              </div>
              <div>
                <p className="text-slate-500">Event ID</p>
                <p className="font-mono text-slate-900 break-all">{alert.eventId}</p>
              </div>
              <div>
                <p className="text-slate-500">Operating Mode</p>
                <p className="font-medium capitalize text-slate-900">
                  {alert.operatingMode || '—'}
                </p>
              </div>
              <div>
                <p className="text-slate-500">Notified At</p>
                <p className="font-medium text-slate-900">
                  {alert.notifiedAt
                    ? format(new Date(alert.notifiedAt), 'dd MMM yyyy, HH:mm:ss')
                    : 'Pending'}
                </p>
              </div>
            </div>

            {(alert.hasImage || alert.hasVideo) && (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                {alert.hasImage && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <ImageIcon className="h-3.5 w-3.5 text-slate-500" />
                      Image
                    </p>
                    {imageFailed ? (
                      <MediaUnavailableBox />
                    ) : (
                      <img
                        src={getAlertMediaUrl(alert.id, 'image')}
                        alt={alert.title || 'Alert snapshot'}
                        className="w-full max-h-64 rounded-[10px] border border-[#E2E8F0] bg-slate-900 object-contain"
                        onError={() => setImgErrorId(alertId)}
                      />
                    )}
                  </div>
                )}

                {alert.hasVideo && (
                  <div className="space-y-2">
                    <p className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                      <VideoIcon className="h-3.5 w-3.5 text-slate-500" />
                      Video
                    </p>
                    {videoFailed ? (
                      <MediaUnavailableBox />
                    ) : (
                      <video
                        controls
                        preload="metadata"
                        src={getAlertMediaUrl(alert.id, 'video')}
                        className="w-full max-h-64 rounded-[10px] border border-[#E2E8F0] bg-black"
                        onError={() => setVidErrorId(alertId)}
                      />
                    )}
                  </div>
                )}
              </div>
            )}

            {isSuperAdmin && alert.rawPayload !== undefined && (
              <div className="rounded-[10px] border border-[#E2E8F0] bg-white">
                <div className="flex items-center justify-between px-3 py-2">
                  <button
                    type="button"
                    onClick={() => setPayloadExpanded((v) => !v)}
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    {payloadExpanded ? (
                      <ChevronDown className="h-3.5 w-3.5" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5" />
                    )}
                    Raw Payload
                  </button>
                  {payloadExpanded && alert.rawPayload && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => void handleCopyPayload()}
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </Button>
                  )}
                </div>
                <div className="collapse-panel" data-open={payloadExpanded}>
                  <div className="collapse-panel-inner">
                    <pre className="max-h-56 overflow-auto border-t border-[#E2E8F0] bg-slate-50 p-3 text-xs text-slate-800">
                      {JSON.stringify(alert.rawPayload, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
