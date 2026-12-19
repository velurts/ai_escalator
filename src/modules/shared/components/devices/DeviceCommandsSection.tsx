import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Activity, Copy, ExternalLink, Link2 } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/modules/shared/components/ui/button';
import {
  CommandStatusBadge,
  CommandStepIndicator,
  DeviceCommandHistory,
} from '@/modules/shared/components/devices/DeviceCommandHistory';
import { DeviceStatusResult } from '@/modules/shared/components/devices/DeviceStatusResult';
import {
  COMMAND_FINAL_STATUSES,
  getCommandTerminalMessage,
} from '@/modules/shared/constants/alerts';
import { deviceKeys } from '@/modules/shared/queries/deviceQueries';
import {
  deviceCommandKeys,
  useCreateDeviceCommand,
} from '@/modules/shared/queries/deviceCommandQueries';
import {
  deviceCommandService,
  getCommandConflictRequestId,
  getDeviceCommandErrorMessage,
} from '@/modules/shared/services/deviceCommandService';
import type { CommandStatus, CommandType, Device } from '@/modules/shared/types';

function formatCountdown(deadlineMs: number, nowMs: number): string {
  const remainingSec = Math.max(0, Math.floor((deadlineMs - nowMs) / 1000));
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface ActiveProgressState {
  requestId: string;
  status: CommandStatus;
  step: string | null;
}

interface CompletedStatusState {
  status: CommandStatus;
  errorCode: string | null;
  result: Record<string, unknown> | null;
}

interface TempUrlState {
  url: string;
  deadlineMs: number;
}

export function DeviceCommandsSection({ device }: { device: Device }) {
  const qc = useQueryClient();
  const deviceId = device.id;
  const isAssigned = device.status === 'ASSIGNED';

  const createCommand = useCreateDeviceCommand();

  const [statusActive, setStatusActive] = useState<ActiveProgressState | null>(null);
  const [urlActive, setUrlActive] = useState<ActiveProgressState | null>(null);
  const [actionError, setActionError] = useState('');

  // Minimal UI-only state copied when terminal status arrives; never cached in React Query
  const [completedStatus, setCompletedStatus] = useState<CompletedStatusState | null>(null);
  const [completedUrlState, setCompletedUrlState] = useState<{
    status: CommandStatus;
    errorCode: string | null;
  } | null>(null);
  const [tempUrlState, setTempUrlState] = useState<TempUrlState | null>(null);
  const [nowMs, setNowMs] = useState(() => Date.now());

  // Live countdown ticker for CAMERA_TEMP_URL; clears URL immediately at expiry
  useEffect(() => {
    if (!tempUrlState) return;
    const timer = window.setInterval(() => {
      const current = Date.now();
      setNowMs(current);
      if (current >= tempUrlState.deadlineMs) {
        setTempUrlState(null);
        setCompletedUrlState({ status: 'EXPIRED', errorCode: null });
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [tempUrlState]);

  const statusReqId = statusActive?.requestId ?? '';
  const urlReqId = urlActive?.requestId ?? '';

  // Poll DEVICE_STATUS sequentially every 2s (never stacks, stops on final/deadline+5s/unmount)
  useEffect(() => {
    if (!statusReqId) return;
    let cancelled = false;
    let timerId: number | undefined;

    const tick = async () => {
      try {
        const cmd = await deviceCommandService.getDeviceCommand(deviceId, statusReqId);
        if (cancelled) return;

        if (COMMAND_FINAL_STATUSES.has(cmd.status)) {
          setCompletedStatus({
            status: cmd.status,
            errorCode: cmd.errorCode,
            result: cmd.result ?? null,
          });
          setStatusActive(null);
          void qc.invalidateQueries({ queryKey: deviceCommandKeys.all(deviceId) });
          if (cmd.status === 'SUCCESS') {
            void qc.invalidateQueries({ queryKey: deviceKeys.detail(deviceId) });
          }
          return;
        }

        const deadlineMs = cmd.deadlineAt ? new Date(cmd.deadlineAt).getTime() : NaN;
        if (!Number.isNaN(deadlineMs) && Date.now() > deadlineMs + 5000) {
          setCompletedStatus({ status: 'TIMEOUT', errorCode: null, result: null });
          setStatusActive(null);
          void qc.invalidateQueries({ queryKey: deviceCommandKeys.all(deviceId) });
          return;
        }

        setStatusActive({ requestId: statusReqId, status: cmd.status, step: cmd.step });
      } catch {
        if (cancelled) return;
      }

      if (!cancelled) {
        timerId = window.setTimeout(() => void tick(), 2000);
      }
    };

    void tick();
    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [deviceId, statusReqId, qc]);

  // Poll CAMERA_TEMP_URL sequentially every 2s; never enters React Query cache
  useEffect(() => {
    if (!urlReqId) return;
    let cancelled = false;
    let timerId: number | undefined;

    const tick = async () => {
      try {
        const cmd = await deviceCommandService.getDeviceCommand(deviceId, urlReqId);
        if (cancelled) return;

        if (COMMAND_FINAL_STATUSES.has(cmd.status)) {
          const deadlineMs = cmd.deadlineAt ? new Date(cmd.deadlineAt).getTime() : 0;
          const rawUrl =
            cmd.status === 'SUCCESS' &&
            cmd.result &&
            typeof cmd.result.url === 'string' &&
            deadlineMs > Date.now()
              ? cmd.result.url
              : null;

          if (rawUrl) {
            setTempUrlState({ url: rawUrl, deadlineMs });
            setNowMs(Date.now());
            setCompletedUrlState(null);
          } else {
            setTempUrlState(null);
            setCompletedUrlState({ status: cmd.status, errorCode: cmd.errorCode });
          }

          setUrlActive(null);
          void qc.invalidateQueries({ queryKey: deviceCommandKeys.all(deviceId) });
          return;
        }

        const deadlineMs = cmd.deadlineAt ? new Date(cmd.deadlineAt).getTime() : NaN;
        if (!Number.isNaN(deadlineMs) && Date.now() > deadlineMs + 5000) {
          setCompletedUrlState({ status: 'TIMEOUT', errorCode: null });
          setUrlActive(null);
          void qc.invalidateQueries({ queryKey: deviceCommandKeys.all(deviceId) });
          return;
        }

        setUrlActive({ requestId: urlReqId, status: cmd.status, step: cmd.step });
      } catch {
        if (cancelled) return;
      }

      if (!cancelled) {
        timerId = window.setTimeout(() => void tick(), 2000);
      }
    };

    void tick();
    return () => {
      cancelled = true;
      if (timerId !== undefined) window.clearTimeout(timerId);
    };
  }, [deviceId, urlReqId, qc]);

  // Clear temporary URL on unmount
  useEffect(() => {
    return () => {
      setTempUrlState(null);
    };
  }, []);

  const triggerCommand = async (command: CommandType) => {
    setActionError('');
    if (command === 'DEVICE_STATUS') {
      setCompletedStatus(null);
    } else {
      setTempUrlState(null);
      setCompletedUrlState(null);
    }

    try {
      const created = await createCommand.mutateAsync({ deviceId, command });
      const nextActive: ActiveProgressState = {
        requestId: created.requestId,
        status: created.status,
        step: created.step,
      };
      if (command === 'DEVICE_STATUS') {
        setStatusActive(nextActive);
      } else {
        setUrlActive(nextActive);
      }
    } catch (err) {
      const conflictReqId = getCommandConflictRequestId(err);
      if (conflictReqId) {
        // Resume polling existing in-flight command without showing an error
        const resume: ActiveProgressState = {
          requestId: conflictReqId,
          status: 'PENDING',
          step: null,
        };
        if (command === 'DEVICE_STATUS') {
          setStatusActive(resume);
        } else {
          setUrlActive(resume);
        }
        return;
      }
      setActionError(getDeviceCommandErrorMessage(err, 'Unable to send command.'));
    }
  };

  const handleCopyTempUrl = async () => {
    if (!tempUrlState) return;
    try {
      await navigator.clipboard.writeText(tempUrlState.url);
      toast.success('Temporary link copied.');
    } catch {
      toast.error('Unable to copy link.');
    }
  };

  const statusTerminalMsg = completedStatus
    ? getCommandTerminalMessage(completedStatus.status)
    : null;
  const urlTerminalMsg = completedUrlState
    ? getCommandTerminalMessage(completedUrlState.status)
    : null;

  return (
    <div className="space-y-4">
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-sm font-semibold text-slate-900">Device Commands</h3>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="button"
              size="sm"
              disabled={!isAssigned || Boolean(statusActive) || createCommand.isPending}
              title={!isAssigned ? 'Device must be ASSIGNED to run commands' : undefined}
              onClick={() => void triggerCommand('DEVICE_STATUS')}
            >
              <Activity className="h-3.5 w-3.5" />
              {statusActive ? 'Checking...' : 'Check device status'}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={!isAssigned || Boolean(urlActive) || createCommand.isPending}
              title={!isAssigned ? 'Device must be ASSIGNED to run commands' : undefined}
              onClick={() => void triggerCommand('CAMERA_TEMP_URL')}
            >
              <Link2 className="h-3.5 w-3.5" />
              {urlActive ? 'Requesting...' : 'Get camera temp URL'}
            </Button>
          </div>
        </div>

        {!isAssigned && (
          <p className="rounded-[8px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            Commands are only available while this device is ASSIGNED.
          </p>
        )}

        {actionError && (
          <p className="rounded-[8px] border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            {actionError}
          </p>
        )}

        {(statusActive || completedStatus) && (
          <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5 animate-card-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">Device Status</span>
              <CommandStatusBadge
                status={statusActive ? statusActive.status : completedStatus!.status}
              />
            </div>

            {statusActive && (
              <CommandStepIndicator status={statusActive.status} step={statusActive.step} />
            )}

            {!statusActive && statusTerminalMsg && (
              <p className="text-xs text-red-700">
                {statusTerminalMsg}
                {completedStatus?.errorCode ? ` (${completedStatus.errorCode})` : ''}
              </p>
            )}

            {!statusActive && completedStatus?.status === 'SUCCESS' && (
              completedStatus.result && Object.keys(completedStatus.result).length > 0 ? (
                <DeviceStatusResult result={completedStatus.result} />
              ) : (
                <p className="text-xs text-slate-500">Command succeeded with no details returned.</p>
              )
            )}
          </div>
        )}

        {(urlActive || tempUrlState || completedUrlState) && (
          <div className="rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 space-y-2.5 animate-card-enter">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-800">Camera Temp URL</span>
              <CommandStatusBadge
                status={
                  urlActive
                    ? urlActive.status
                    : tempUrlState
                    ? 'SUCCESS'
                    : completedUrlState!.status
                }
              />
            </div>

            {urlActive && (
              <CommandStepIndicator status={urlActive.status} step={urlActive.step} />
            )}

            {!urlActive && tempUrlState && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs text-slate-600">
                  Expires in{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {formatCountdown(tempUrlState.deadlineMs, nowMs)}
                  </span>
                </span>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => void handleCopyTempUrl()}
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </Button>
                  <Button asChild size="sm">
                    <a href={tempUrlState.url} target="_blank" rel="noopener noreferrer">
                      <ExternalLink className="h-3.5 w-3.5" />
                      Open in new tab
                    </a>
                  </Button>
                </div>
              </div>
            )}

            {!urlActive && !tempUrlState && urlTerminalMsg && (
              <p className="text-xs text-red-700">
                {urlTerminalMsg}
                {completedUrlState?.errorCode ? ` (${completedUrlState.errorCode})` : ''}
              </p>
            )}
          </div>
        )}
      </div>

      <DeviceCommandHistory deviceId={deviceId} />
    </div>
  );
}
