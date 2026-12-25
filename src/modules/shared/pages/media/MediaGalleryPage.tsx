import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { format } from 'date-fns';
import { Calendar, Play, RefreshCw, X } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { Button } from '@/modules/shared/components/ui/button';
import { Select } from '@/modules/shared/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import { EmptyState } from '@/modules/shared/components/common/EmptyState';
import { ErrorState } from '@/modules/shared/components/common/ErrorState';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { PageHeader } from '@/modules/shared/components/common/PageHeader';
import { Pagination } from '@/modules/shared/components/common/Pagination';
import { SearchInput } from '@/modules/shared/components/common/SearchInput';
import { MediaViewerDialog } from '@/modules/shared/components/media/MediaViewerDialog';
import { useAuth } from '@/modules/shared/hooks/useAuth';
import { useMediaDevices, useMediaFiles } from '@/modules/shared/queries/mediaQueries';
import { useAllOrganizations } from '@/modules/super-admin/queries/organizationQueries';
import { useAppSelector } from '@/redux/hooks';
import {
  formatFileSize,
  getMediaErrorMessage,
  getMediaFileUrl,
} from '@/modules/shared/services/mediaService';
import type { MediaFile, MediaKind } from '@/modules/shared/types/media';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';

const PAGE_SIZE_OPTIONS = [
  { label: '12 / page', value: '12' },
  { label: '24 / page', value: '24' },
  { label: '48 / page', value: '48' },
];
const VALID_PAGE_SIZES = [12, 24, 48] as const;

function toLocalStartIso(dateStr: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return undefined;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

function toLocalEndIso(dateStr: string): string | undefined {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return undefined;
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

function ImageTile({
  deviceId,
  file,
  onOpen,
}: {
  deviceId: string;
  file: MediaFile;
  onOpen: () => void;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white text-left transition hover:border-slate-300 hover:shadow-sm cursor-pointer"
    >
      <div className="relative flex aspect-video w-full items-center justify-center bg-slate-100">
        {failed ? (
          <span className="px-3 text-center text-xs font-medium text-slate-500">
            Media is not available right now
          </span>
        ) : (
          <img
            src={getMediaFileUrl(deviceId, 'image', file.name, false)}
            alt={file.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition group-hover:scale-[1.02]"
            onError={() => setFailed(true)}
          />
        )}
      </div>
      <div className="space-y-0.5 p-2.5">
        <p className="truncate font-mono text-xs font-medium text-slate-900" title={file.name}>
          {file.name}
        </p>
        <p className="text-[11px] text-slate-500">
          {format(new Date(file.modifiedAt), 'dd MMM yyyy, HH:mm')} · {formatFileSize(file.size)}
        </p>
      </div>
    </button>
  );
}

function VideoTile({
  deviceId,
  file,
  onOpen,
}: {
  deviceId: string;
  file: MediaFile;
  onOpen: () => void;
}) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [posterFailed, setPosterFailed] = useState(false);
  const [videoFailed, setVideoFailed] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  const hasPoster = Boolean(file.posterName) && !posterFailed;

  useEffect(() => {
    if (hasPoster || isVisible) return;
    const el = containerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '100px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasPoster, isVisible]);

  return (
    <button
      type="button"
      onClick={onOpen}
      className="group overflow-hidden rounded-[12px] border border-[#E2E8F0] bg-white text-left transition hover:border-slate-300 hover:shadow-sm cursor-pointer"
    >
      <div
        ref={containerRef}
        className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-slate-900 text-white"
      >
        {hasPoster && file.posterName ? (
          <img
            src={getMediaFileUrl(deviceId, 'image', file.posterName, false)}
            alt={file.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition group-hover:scale-[1.02]"
            onError={() => setPosterFailed(true)}
          />
        ) : isVisible && !videoFailed ? (
          <video
            src={getMediaFileUrl(deviceId, 'video', file.name, false)}
            muted
            playsInline
            preload="metadata"
            onLoadedMetadata={(e) => {
              try {
                e.currentTarget.currentTime = 0.1;
              } catch {
                // Ignore seek errors on unsupported codecs.
              }
            }}
            onError={() => setVideoFailed(true)}
            className="h-full w-full object-cover"
          />
        ) : null}
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-black/45 backdrop-blur-xs transition group-hover:scale-105 group-hover:bg-black/60">
            <Play className="h-5 w-5 fill-current pl-0.5 text-white" />
          </div>
        </div>
      </div>
      <div className="space-y-0.5 p-2.5">
        <p className="truncate font-mono text-xs font-medium text-slate-900" title={file.name}>
          {file.name}
        </p>
        <p className="text-[11px] text-slate-500">
          {format(new Date(file.modifiedAt), 'dd MMM yyyy, HH:mm')} · {formatFileSize(file.size)}
        </p>
      </div>
    </button>
  );
}

export function MediaGalleryPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { isSuperAdmin, isAdmin: isOrgAdmin } = useAuth();
  const selectedReduxOrgId = useAppSelector((s) => s.auth.selectedOrgId) ?? '';
  const canDownload = isSuperAdmin || isOrgAdmin;
  const showOrgFilter = isSuperAdmin || isOrgAdmin;

  const [deviceSearch, setDeviceSearch] = useState('');
  const [selectedFile, setSelectedFile] = useState<MediaFile | null>(null);

  const rawOrgIdParam = searchParams.get('orgId');
  const effectiveOrgId = showOrgFilter
    ? (rawOrgIdParam !== null ? rawOrgIdParam : isOrgAdmin ? selectedReduxOrgId : '')
    : '';

  const deviceId = searchParams.get('deviceId') || '';
  const rawKind = searchParams.get('kind');
  const kind: MediaKind = rawKind === 'video' ? 'video' : 'image';
  const fromDate = searchParams.get('from') || '';
  const toDate = searchParams.get('to') || '';
  const page = Math.max(1, Number.parseInt(searchParams.get('page') || '1', 10) || 1);
  const rawLimit = Number.parseInt(searchParams.get('limit') || '24', 10);
  const limit = VALID_PAGE_SIZES.includes(rawLimit as (typeof VALID_PAGE_SIZES)[number])
    ? rawLimit
    : 24;

  const updateParams = useCallback(
    (patch: Record<string, string | null>, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      for (const [k, v] of Object.entries(patch)) {
        if (v === null || v === '') next.delete(k);
        else next.set(k, v);
      }
      if (resetPage) next.set('page', '1');
      setSearchParams(next, { replace: true });
    },
    [searchParams, setSearchParams]
  );

  const { data: orgsData } = useAllOrganizations(undefined, showOrgFilter);
  const orgOptions = useMemo(
    () =>
      (orgsData ?? []).map((o) => ({
        value: String(o.id),
        label: o.name,
      })),
    [orgsData]
  );

  const {
    data: devicesData,
    isLoading: devicesLoading,
    isError: devicesError,
    error: devicesErrorObj,
    refetch: refetchDevices,
  } = useMediaDevices({
    search: deviceSearch || undefined,
    orgId: effectiveOrgId || undefined,
    page: 1,
    limit: 100,
  });

  const devices = useMemo(() => devicesData?.items ?? [], [devicesData]);
  const deviceOptions = useMemo(
    () =>
      devices.map((d) => ({
        value: d.id,
        label: `${d.serialNo}${d.name ? ` · ${d.name}` : ''}${
          d.place?.name ? ` (${d.place.name}${d.org?.name ? ` — ${d.org.name}` : ''})` : ''
        }`,
      })),
    [devices]
  );

  useEffect(() => {
    if (devicesLoading || devices.length === 0) return;
    if (!deviceId) {
      updateParams({ deviceId: devices[0].id }, true);
    }
  }, [devicesLoading, devices, deviceId, updateParams]);

  const fromIso = useMemo(() => toLocalStartIso(fromDate), [fromDate]);
  const toIso = useMemo(() => toLocalEndIso(toDate), [toDate]);

  const {
    data: filesData,
    isLoading: filesLoading,
    isFetching: filesFetching,
    isError: filesError,
    error: filesErrorObj,
    refetch: refetchFiles,
  } = useMediaFiles(
    { deviceId, kind, from: fromIso, to: toIso, page, limit },
    Boolean(deviceId)
  );

  const files = filesData?.items ?? [];
  const pagination = filesData?.pagination;
  const truncated = Boolean(filesData?.truncated);
  const filesStatus = filesError ? normalizeApiError(filesErrorObj).status : null;

  return (
    <div className="space-y-5">
      <PageHeader
        title="Media Gallery"
        hideRefresh
        actions={
          <Button
            variant="default"
            size="sm"
            onClick={() => void refetchFiles()}
            disabled={!deviceId || filesFetching}
          >
            <RefreshCw className={`h-4 w-4 ${filesFetching ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        }
      />

      <div className="space-y-3 rounded-[12px] border border-[#E2E8F0] bg-white p-4">
        {/* Row 1: Organization & device filters */}
        <div
          className={`grid grid-cols-1 gap-3 sm:grid-cols-2 ${
            showOrgFilter ? 'lg:grid-cols-4' : 'lg:grid-cols-3'
          }`}
        >
          {showOrgFilter && (
            <Select
              aria-label="Filter by organization"
              placeholder="All organizations"
              options={orgOptions}
              value={effectiveOrgId}
              onChange={(e) => {
                setSelectedFile(null);
                updateParams({ orgId: e.target.value || '', deviceId: null }, true);
              }}
            />
          )}
          <SearchInput
            value={deviceSearch}
            onChange={setDeviceSearch}
            placeholder="Search device..."
            className="w-full"
          />
          <div className={showOrgFilter ? 'sm:col-span-2 lg:col-span-2' : 'sm:col-span-1 lg:col-span-2'}>
            <Select
              aria-label="Select device"
              placeholder={devicesLoading ? 'Loading devices...' : 'Select device'}
              options={deviceOptions}
              value={deviceId}
              onChange={(e) => {
                setSelectedFile(null);
                updateParams({ deviceId: e.target.value || null }, true);
              }}
              disabled={devicesLoading || devices.length === 0}
            />
          </div>
        </div>

        {/* Row 2: Date range & page size */}
        <div className="flex flex-col gap-3 border-t border-[#F1F5F9] pt-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:flex lg:items-center">
            <label className="group flex h-11 min-w-0 items-center gap-2 rounded-[8px] border border-[#CBD5E1] bg-white px-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-400 focus-within:border-[#123B32] focus-within:ring-2 focus-within:ring-[#123B32]/20 lg:w-52">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-focus-within:text-[#123B32]" />
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
                From
              </span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => updateParams({ from: e.target.value || null }, true)}
                aria-label="From date"
                className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-slate-900 outline-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
              />
              {fromDate && (
                <button
                  type="button"
                  onClick={() => updateParams({ from: null }, true)}
                  aria-label="Clear from date"
                  className="shrink-0 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>

            <label className="group flex h-11 min-w-0 items-center gap-2 rounded-[8px] border border-[#CBD5E1] bg-white px-3 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-colors hover:border-slate-400 focus-within:border-[#123B32] focus-within:ring-2 focus-within:ring-[#123B32]/20 lg:w-52">
              <Calendar className="h-4 w-4 shrink-0 text-slate-400 transition-colors group-focus-within:text-[#123B32]" />
              <span className="shrink-0 text-xs font-semibold uppercase tracking-wide text-slate-500">
                To
              </span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => updateParams({ to: e.target.value || null }, true)}
                aria-label="To date"
                className="min-w-0 flex-1 bg-transparent text-[14px] font-medium text-slate-900 outline-none [&::-webkit-calendar-picker-indicator]:cursor-pointer [&::-webkit-calendar-picker-indicator]:opacity-60 hover:[&::-webkit-calendar-picker-indicator]:opacity-100"
              />
              {toDate && (
                <button
                  type="button"
                  onClick={() => updateParams({ to: null }, true)}
                  aria-label="Clear to date"
                  className="shrink-0 rounded p-0.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </label>
          </div>

          <div className="flex items-center gap-2 sm:justify-end">
            {(fromDate || toDate) && (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-11"
                onClick={() => updateParams({ from: null, to: null }, true)}
              >
                <X className="h-4 w-4" />
                Clear dates
              </Button>
            )}
            <Select
              aria-label="Page size"
              options={PAGE_SIZE_OPTIONS}
              value={String(limit)}
              onChange={(e) => updateParams({ limit: e.target.value }, true)}
              className="w-full sm:w-36"
            />
          </div>
        </div>
      </div>

      <Tabs
        value={kind}
        onValueChange={(val) => {
          setSelectedFile(null);
          updateParams({ kind: val === 'video' ? 'video' : 'image' }, true);
        }}
      >
        <TabsList>
          <TabsTrigger value="image">Images</TabsTrigger>
          <TabsTrigger value="video">Videos</TabsTrigger>
        </TabsList>
      </Tabs>

      {devicesError ? (
        <ErrorState
          message={getMediaErrorMessage(devicesErrorObj, 'Unable to load devices.')}
          onRetry={() => void refetchDevices()}
        />
      ) : !devicesLoading && devices.length === 0 ? (
        <EmptyState
          title="No devices available"
          description="No devices are assigned to your account."
        />
      ) : !deviceId || filesLoading ? (
        <LoadingSkeleton rows={6} />
      ) : filesError ? (
        <ErrorState
          message={getMediaErrorMessage(filesErrorObj, 'Unable to retrieve media from server.')}
          onRetry={filesStatus === 503 ? undefined : () => void refetchFiles()}
        />
      ) : files.length === 0 ? (
        <EmptyState title="No files found" />
      ) : (
        <div className="space-y-4">
          {truncated && (
            <div className="rounded-[10px] border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
              Showing the latest 50,000 files
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
            {files.map((file) =>
              file.kind === 'image' ? (
                <ImageTile
                  key={`${deviceId}:${file.name}`}
                  deviceId={deviceId}
                  file={file}
                  onOpen={() => setSelectedFile(file)}
                />
              ) : (
                <VideoTile
                  key={`${deviceId}:${file.name}`}
                  deviceId={deviceId}
                  file={file}
                  onOpen={() => setSelectedFile(file)}
                />
              )
            )}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <Pagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              total={pagination.total}
              pageSize={pagination.limit}
              onPageChange={(nextPage) => updateParams({ page: String(nextPage) }, false)}
            />
          )}
        </div>
      )}

      <MediaViewerDialog
        deviceId={deviceId}
        file={selectedFile}
        canDownload={canDownload}
        onClose={() => setSelectedFile(null)}
      />
    </div>
  );
}
