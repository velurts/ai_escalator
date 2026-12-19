import {
  Camera,
  Clock,
  Cpu,
  HardDrive,
  MemoryStick,
  Server,
  Thermometer,
  Wifi,
} from 'lucide-react';

function toNumber(value: unknown): number | null {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const n = Number(value);
    if (Number.isFinite(n)) return n;
  }
  return null;
}

function clampPct(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function getUsageBarColor(pct: number): string {
  if (pct >= 85) return 'bg-red-500';
  if (pct >= 65) return 'bg-amber-500';
  return 'bg-[#16A36A]';
}

function getTempBarColor(tempC: number): string {
  if (tempC >= 75) return 'bg-red-500';
  if (tempC >= 60) return 'bg-amber-500';
  return 'bg-[#16A36A]';
}

function formatUptime(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const days = Math.floor(total / 86400);
  const hours = Math.floor((total % 86400) / 3600);
  const mins = Math.floor((total % 3600) / 60);
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0 || days > 0) parts.push(`${hours}h`);
  parts.push(`${mins}m`);
  return parts.join(' ');
}

function formatStatusLabel(raw: unknown): string {
  if (typeof raw === 'boolean') return raw ? 'Configured' : 'Not configured';
  if (typeof raw !== 'string' || !raw.trim()) return '—';
  return raw.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

function getStatusPillTone(raw: unknown): string {
  if (raw === true) return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  if (raw === false) return 'border-slate-200 bg-slate-100 text-slate-600';
  const s = String(raw ?? '').toLowerCase();
  if (['active', 'online', 'connected', 'ok', 'healthy', 'verified'].includes(s)) {
    return 'border-emerald-200 bg-emerald-50 text-emerald-700';
  }
  if (['not_verified', 'pending', 'warning', 'unknown'].includes(s)) {
    return 'border-amber-200 bg-amber-50 text-amber-800';
  }
  if (['inactive', 'offline', 'failed', 'error', 'disconnected'].includes(s)) {
    return 'border-red-200 bg-red-50 text-red-700';
  }
  return 'border-slate-200 bg-slate-100 text-slate-700';
}

const HANDLED_KEYS = new Set([
  'cpu_percent',
  'ram_percent',
  'ram_used_mb',
  'ram_total_mb',
  'disk_percent',
  'disk_free_gb',
  'cpu_temp_c',
  'uptime_seconds',
  'application_service',
  'camera_connection',
  'camera_configured',
  'camera_ip',
]);

interface GaugeCardProps {
  label: string;
  valueText: string;
  subtext?: string;
  percent: number;
  barColor: string;
  icon: React.ReactNode;
}

function GaugeCard({ label, valueText, subtext, percent, barColor, icon }: GaugeCardProps) {
  const clamped = clampPct(percent);
  return (
    <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs transition hover:border-[#123B32]/30">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">
          {label}
        </span>
        <span className="flex h-8 w-8 items-center justify-center rounded-[8px] bg-emerald-50 text-[#123B32]">
          {icon}
        </span>
      </div>

      <p className="mt-2.5 text-2xl font-extrabold tracking-tight text-slate-900 tabular-nums">
        {valueText}
      </p>

      <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
        <div
          className={`h-full rounded-full transition-all duration-500 ease-out ${barColor}`}
          style={{ width: `${clamped}%` }}
        />
      </div>

      {subtext && (
        <p className="mt-2 text-xs font-medium text-slate-500 tabular-nums">{subtext}</p>
      )}
    </div>
  );
}

export function DeviceStatusResult({ result }: { result: Record<string, unknown> }) {
  const cpuPct = toNumber(result.cpu_percent);
  const ramPct = toNumber(result.ram_percent);
  const ramUsed = toNumber(result.ram_used_mb);
  const ramTotal = toNumber(result.ram_total_mb);
  const diskPct = toNumber(result.disk_percent);
  const diskFree = toNumber(result.disk_free_gb);
  const cpuTemp = toNumber(result.cpu_temp_c);
  const uptimeSec = toNumber(result.uptime_seconds);

  const hasGauge = cpuPct !== null || ramPct !== null || diskPct !== null || cpuTemp !== null;
  const hasInfo =
    uptimeSec !== null ||
    'application_service' in result ||
    'camera_connection' in result ||
    'camera_configured' in result ||
    'camera_ip' in result;

  const extraEntries = Object.entries(result).filter(([k]) => !HANDLED_KEYS.has(k));

  return (
    <div className="space-y-3">
      {hasGauge && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {cpuPct !== null && (
            <GaugeCard
              label="CPU Usage"
              valueText={`${cpuPct.toFixed(1)}%`}
              percent={cpuPct}
              barColor={getUsageBarColor(cpuPct)}
              icon={<Cpu className="h-4 w-4" />}
            />
          )}

          {ramPct !== null && (
            <GaugeCard
              label="Memory"
              valueText={`${ramPct.toFixed(1)}%`}
              subtext={
                ramUsed !== null && ramTotal !== null
                  ? `${ramUsed.toFixed(1)} / ${ramTotal.toFixed(1)} MB`
                  : undefined
              }
              percent={ramPct}
              barColor={getUsageBarColor(ramPct)}
              icon={<MemoryStick className="h-4 w-4" />}
            />
          )}

          {diskPct !== null && (
            <GaugeCard
              label="Disk Usage"
              valueText={`${diskPct.toFixed(1)}%`}
              subtext={diskFree !== null ? `${diskFree.toFixed(2)} GB free` : undefined}
              percent={diskPct}
              barColor={getUsageBarColor(diskPct)}
              icon={<HardDrive className="h-4 w-4" />}
            />
          )}

          {cpuTemp !== null && (
            <GaugeCard
              label="CPU Temp"
              valueText={`${cpuTemp.toFixed(1)} °C`}
              percent={cpuTemp}
              barColor={getTempBarColor(cpuTemp)}
              icon={<Thermometer className="h-4 w-4" />}
            />
          )}
        </div>
      )}

      {hasInfo && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {uptimeSec !== null && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Clock className="h-3.5 w-3.5 text-[#123B32]" />
                Uptime
              </div>
              <p className="mt-2 text-lg font-bold text-slate-900 tabular-nums">
                {formatUptime(uptimeSec)}
              </p>
            </div>
          )}

          {'application_service' in result && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Server className="h-3.5 w-3.5 text-[#123B32]" />
                App Service
              </div>
              <span
                className={`mt-2 inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusPillTone(result.application_service)}`}
              >
                {formatStatusLabel(result.application_service)}
              </span>
            </div>
          )}

          {('camera_connection' in result || 'camera_configured' in result) && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Camera className="h-3.5 w-3.5 text-[#123B32]" />
                Camera Status
              </div>
              <div className="mt-2 flex flex-wrap items-center gap-1.5">
                {'camera_connection' in result && (
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusPillTone(result.camera_connection)}`}
                  >
                    {formatStatusLabel(result.camera_connection)}
                  </span>
                )}
                {'camera_configured' in result && (
                  <span
                    className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-bold ${getStatusPillTone(result.camera_configured)}`}
                  >
                    {formatStatusLabel(result.camera_configured)}
                  </span>
                )}
              </div>
            </div>
          )}

          {'camera_ip' in result && (
            <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                <Wifi className="h-3.5 w-3.5 text-[#123B32]" />
                Camera IP
              </div>
              <p className="mt-2 font-mono text-base font-bold text-slate-900 break-all">
                {typeof result.camera_ip === 'string' && result.camera_ip.trim()
                  ? result.camera_ip
                  : '—'}
              </p>
            </div>
          )}
        </div>
      )}

      {extraEntries.length > 0 && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {extraEntries.map(([key, value]) => (
            <div
              key={key}
              className="rounded-[12px] border border-[#E2E8F0] bg-white p-3.5 shadow-xs"
            >
              <p className="text-xs font-bold uppercase tracking-wide text-slate-600 break-all">
                {key.replace(/_/g, ' ')}
              </p>
              <p className="mt-1 font-mono text-sm font-bold text-slate-900 break-all">
                {typeof value === 'object' && value !== null
                  ? JSON.stringify(value)
                  : String(value ?? '—')}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
