import { useMemo, useRef, useState } from 'react';
import { Cpu, MemoryStick, Thermometer } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/modules/shared/components/common/EmptyState';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { Select } from '@/modules/shared/components/ui/select';
import { ROUTES } from '@/config/routes';
import { useDeviceHealthAnalytics } from '@/modules/shared/queries/deviceQueries';
import { getDeviceErrorMessage } from '@/modules/shared/services/deviceService';
import type {
  HealthAnalyticsItem,
  HealthAnalyticsRange,
  HealthMetricKey,
} from '@/modules/shared/types/deviceAnalytics';
import { formatRelativeTime } from '@/modules/shared/utils/formatters';

const LIMITS_STORAGE_KEY = 'esc_health_limits_v1';

interface LimitsState {
  temp: number;
  cpu: number;
  ram: number;
}

const DEFAULT_LIMITS: LimitsState = {
  temp: 75,
  cpu: 85,
  ram: 85,
};

const METRIC_META: Record<
  HealthMetricKey,
  {
    label: string;
    limitLabel: string;
    unit: string;
    min: number;
    max: number;
    step: number;
    defaultYMax: number;
    icon: typeof Thermometer;
  }
> = {
  temp: {
    label: 'TEMPERATURE',
    limitLabel: 'TEMPERATURE LIMIT',
    unit: '°C',
    min: 20,
    max: 120,
    step: 1,
    defaultYMax: 100,
    icon: Thermometer,
  },
  cpu: {
    label: 'CPU %',
    limitLabel: 'CPU LIMIT',
    unit: '%',
    min: 10,
    max: 100,
    step: 1,
    defaultYMax: 100,
    icon: Cpu,
  },
  ram: {
    label: 'RAM %',
    limitLabel: 'RAM LIMIT',
    unit: '%',
    min: 10,
    max: 100,
    step: 1,
    defaultYMax: 100,
    icon: MemoryStick,
  },
};

const RANGE_OPTIONS = [
  { label: 'Last 24h', value: '24h' },
  { label: 'Last 7 days', value: '7d' },
  { label: 'Last 30 days', value: '30d' },
  { label: 'All time', value: 'all' },
];

function loadSavedLimits(): LimitsState {
  try {
    const raw = localStorage.getItem(LIMITS_STORAGE_KEY);
    if (!raw) return DEFAULT_LIMITS;
    const parsed = JSON.parse(raw) as Partial<LimitsState>;
    return {
      temp: Number.isFinite(Number(parsed.temp)) ? Number(parsed.temp) : DEFAULT_LIMITS.temp,
      cpu: Number.isFinite(Number(parsed.cpu)) ? Number(parsed.cpu) : DEFAULT_LIMITS.cpu,
      ram: Number.isFinite(Number(parsed.ram)) ? Number(parsed.ram) : DEFAULT_LIMITS.ram,
    };
  } catch {
    return DEFAULT_LIMITS;
  }
}

function truncateLabel(text: string, maxLen = 16): string {
  return text.length > maxLen ? `${text.slice(0, maxLen - 1)}…` : text;
}

interface DeviceHealthAnalyticsProps {
  panelMode: 'super-admin' | 'admin' | 'user';
  search?: string;
  orgId?: string;
  placeId?: string;
  enabled: boolean;
  refetchInterval?: number | false;
}

export function DeviceHealthAnalytics({
  panelMode,
  search,
  orgId,
  placeId,
  enabled,
  refetchInterval,
}: DeviceHealthAnalyticsProps) {
  const navigate = useNavigate();
  const [metric, setMetric] = useState<HealthMetricKey>('temp');
  const [range, setRange] = useState<HealthAnalyticsRange>('7d');
  const [limits, setLimits] = useState<LimitsState>(() => loadSavedLimits());
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const [hovered, setHovered] = useState<{
    item: HealthAnalyticsItem;
    left: number;
    top: number;
  } | null>(null);

  const meta = METRIC_META[metric];
  const currentLimit = limits[metric];

  const updateLimit = (value: number) => {
    setLimits((prev) => {
      const next = { ...prev, [metric]: value };
      try {
        localStorage.setItem(LIMITS_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors.
      }
      return next;
    });
  };

  const { data, isLoading, isError, error, refetch } = useDeviceHealthAnalytics(
    {
      range,
      ...(orgId ? { orgId } : {}),
      ...(placeId && placeId !== 'ALL' ? { placeId } : {}),
      ...(search ? { search } : {}),
    },
    enabled,
    refetchInterval
  );

  const chartItems = useMemo(() => {
    return (data?.items ?? []).filter((item) => item.metrics[metric] !== null);
  }, [data?.items, metric]);

  const yMax = useMemo(() => {
    let highest = Math.max(meta.defaultYMax, currentLimit);
    for (const item of chartItems) {
      const m = item.metrics[metric];
      if (m && m.max > highest) highest = m.max;
    }
    if (metric === 'temp') {
      return Math.ceil((highest + 5) / 20) * 20;
    }
    return Math.max(100, Math.ceil(highest / 20) * 20);
  }, [chartItems, metric, meta.defaultYMax, currentLimit]);

  const ticks = useMemo(() => {
    const step = yMax / 4;
    return [0, step, step * 2, step * 3, yMax].map((v) => Math.round(v));
  }, [yMax]);

  const padLeft = 58;
  const padRight = 24;
  const padTop = 38;
  const padBottom = 108;
  const plotHeight = 320;
  const slotWidth = chartItems.length <= 10 ? 78 : 54;
  const svgWidth = Math.max(720, padLeft + padRight + Math.max(chartItems.length, 1) * slotWidth);
  const svgHeight = padTop + plotHeight + padBottom;

  const valueToY = (val: number) => {
    const clamped = Math.max(0, Math.min(yMax, val));
    return padTop + plotHeight - (clamped / yMax) * plotHeight;
  };

  const limitY = valueToY(currentLimit);

  const openDevice = (id: string) => {
    navigate(
      panelMode === 'user'
        ? ROUTES.USER.CAMERA_DETAILS(id)
        : panelMode === 'admin'
        ? ROUTES.ADMIN.CAMERA_DETAILS(id)
        : ROUTES.SUPER_ADMIN.CAMERA_DETAILS(id)
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[14px] border border-[#E2E8F0] bg-white p-3 sm:p-4 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-slate-50 p-1">
          {(['temp', 'cpu', 'ram'] as HealthMetricKey[]).map((key) => {
            const m = METRIC_META[key];
            const Icon = m.icon;
            const active = metric === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setMetric(key);
                  setHovered(null);
                }}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold tracking-wide transition cursor-pointer ${
                  active
                    ? 'bg-white text-blue-600 shadow-sm ring-1 ring-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {m.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Select
            aria-label="Analytics time range"
            options={RANGE_OPTIONS}
            value={range}
            onChange={(e) => setRange(e.target.value as HealthAnalyticsRange)}
            className="w-full sm:w-40"
          />

          <div className="flex flex-1 items-center gap-3 rounded-full border border-[#E2E8F0] bg-slate-50 px-3 py-1.5 sm:flex-initial">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-blue-600 px-3 py-1 text-[11px] font-bold tracking-wide text-white">
              <meta.icon className="h-3 w-3" />
              {meta.limitLabel}
            </span>
            <input
              type="range"
              min={meta.min}
              max={meta.max}
              step={meta.step}
              value={currentLimit}
              onChange={(e) => updateLimit(Number(e.target.value))}
              aria-label={meta.limitLabel}
              className="h-1.5 w-28 cursor-pointer accent-blue-600 sm:w-36"
            />
            <span className="min-w-[44px] text-right text-xs font-extrabold text-blue-700 tabular-nums">
              {currentLimit}
              {meta.unit}
            </span>
          </div>
        </div>
      </div>

      <div className="relative rounded-[14px] border border-[#E2E8F0] bg-white p-4">
        {isLoading ? (
          <LoadingSkeleton rows={6} />
        ) : isError ? (
          <ErrorState
            message={getDeviceErrorMessage(error, 'Unable to load health analytics.')}
            onRetry={() => void refetch()}
          />
        ) : chartItems.length === 0 ? (
          <EmptyState
            title="No health data available"
            description="No devices have readings for this metric in the selected range."
          />
        ) : (
          <div
            ref={scrollRef}
            className="overflow-x-auto pb-2"
            onMouseLeave={() => setHovered(null)}
            onScroll={() => setHovered(null)}
          >
            <svg
              width={svgWidth}
              height={svgHeight}
              viewBox={`0 0 ${svgWidth} ${svgHeight}`}
              className="block select-none"
              role="img"
              aria-label={`${meta.label} candlestick analytics chart`}
            >
              {ticks.map((tick) => {
                const y = valueToY(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={padLeft}
                      x2={svgWidth - padRight}
                      y1={y}
                      y2={y}
                      stroke="#F1F5F9"
                      strokeWidth={1}
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      fill="#334155"
                      fontSize={12}
                      fontWeight={700}
                    >
                      {tick}
                      {meta.unit}
                    </text>
                  </g>
                );
              })}

              {/* Threshold limit line */}
              <line
                x1={padLeft}
                x2={svgWidth - padRight}
                y1={limitY}
                y2={limitY}
                stroke="#2563EB"
                strokeWidth={2}
              />
              <text
                x={padLeft + (svgWidth - padLeft - padRight) / 2}
                y={Math.max(16, limitY - 9)}
                textAnchor="middle"
                fill="#2563EB"
                fontSize={12}
                fontWeight={800}
              >
                {`${meta.limitLabel} : ${currentLimit}${meta.unit}`}
              </text>

              {chartItems.map((item, idx) => {
                const stats = item.metrics[metric]!;
                const cx = padLeft + idx * slotWidth + slotWidth / 2;
                const yMin = valueToY(stats.min);
                const yMaxPx = valueToY(stats.max);
                const yOpen = valueToY(stats.open);
                const yClose = valueToY(stats.close);
                const bodyTop = Math.min(yOpen, yClose);
                const bodyHeight = Math.max(4, Math.abs(yClose - yOpen));
                const bodyWidth = chartItems.length <= 10 ? 28 : 20;
                const breached = stats.max >= currentLimit || stats.close >= currentLimit;
                const color = breached ? '#EF4444' : '#10B981';
                const labelText = truncateLabel(item.name || item.place?.name || item.serialNo);

                return (
                  <g
                    key={item.id}
                    className="cursor-pointer"
                    onClick={() => openDevice(item.id)}
                    onMouseLeave={() => setHovered(null)}
                    onMouseEnter={() => {
                      const containerWidth = scrollRef.current?.clientWidth ?? svgWidth;
                      const scrollLeft = scrollRef.current?.scrollLeft ?? 0;
                      const tooltipWidth = 224;
                      const relX = cx - scrollLeft;
                      const placeRight = relX + 20 + tooltipWidth <= containerWidth - 8;
                      const left = Math.max(
                        8,
                        Math.min(
                          containerWidth - tooltipWidth - 8,
                          placeRight ? relX + 20 : relX - tooltipWidth - 20
                        )
                      );
                      const top = Math.max(8, Math.min(Math.min(yMaxPx, bodyTop), plotHeight - 20));
                      setHovered({ item, left, top });
                    }}
                  >
                    <rect
                      x={cx - slotWidth / 2}
                      y={padTop}
                      width={slotWidth}
                      height={plotHeight + 4}
                      fill="transparent"
                    />
                    <line
                      x1={cx}
                      x2={cx}
                      y1={yMaxPx}
                      y2={yMin}
                      stroke="#64748B"
                      strokeWidth={2}
                      strokeLinecap="round"
                    />
                    <rect
                      x={cx - bodyWidth / 2}
                      y={bodyTop - (Math.abs(yClose - yOpen) < 4 ? 2 : 0)}
                      width={bodyWidth}
                      height={bodyHeight}
                      rx={2}
                      fill={color}
                    />
                    <text
                      x={cx}
                      y={padTop + plotHeight + 16}
                      textAnchor="end"
                      fill="#0F172A"
                      fontSize={11}
                      fontWeight={700}
                      transform={`rotate(-52 ${cx} ${padTop + plotHeight + 16})`}
                    >
                      {labelText}
                    </text>
                  </g>
                );
              })}
            </svg>

            {hovered && (() => {
              const s = hovered.item.metrics[metric]!;
              const breached = s.max >= currentLimit || s.close >= currentLimit;
              return (
                <div
                  style={{ left: hovered.left, top: hovered.top }}
                  className="pointer-events-none absolute z-20 w-56 rounded-[10px] border border-[#E2E8F0] bg-white/95 p-3 text-xs shadow-lg backdrop-blur-xs"
                >
                  <p className="truncate font-bold text-slate-900">
                    {hovered.item.name || hovered.item.serialNo}
                  </p>
                  <p className="truncate font-mono text-[11px] text-slate-500">
                    {hovered.item.serialNo}
                  </p>
                  {hovered.item.place && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-600">
                      {hovered.item.org?.name ? `${hovered.item.org.name} · ` : ''}
                      {hovered.item.place.name}
                    </p>
                  )}
                  <div className="mt-2 grid grid-cols-2 gap-1.5 border-t border-slate-100 pt-2 tabular-nums">
                    <span className="text-slate-500">Open</span>
                    <span className="text-right font-semibold text-slate-900">
                      {s.open.toFixed(1)}
                      {meta.unit}
                    </span>
                    <span className="text-slate-500">Latest</span>
                    <span className={`text-right font-bold ${breached ? 'text-red-600' : 'text-emerald-600'}`}>
                      {s.close.toFixed(1)}
                      {meta.unit}
                    </span>
                    <span className="text-slate-500">Min / Max</span>
                    <span className="text-right font-semibold text-slate-900">
                      {s.min.toFixed(1)} / {s.max.toFixed(1)}
                      {meta.unit}
                    </span>
                    <span className="text-slate-500">Samples</span>
                    <span className="text-right font-semibold text-slate-900">{s.sampleCount}</span>
                  </div>
                  {hovered.item.lastHealthAt && (
                    <p className="mt-1.5 text-[10px] text-slate-500">
                      Updated {formatRelativeTime(hovered.item.lastHealthAt)}
                    </p>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>
    </div>
  );
}
