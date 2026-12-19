import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Copy,
  ExternalLink,
  Maximize2,
  Minimize2,
  Video,
  VideoOff,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/modules/shared/components/ui/button';

type StreamKind = 'video' | 'mjpeg' | 'hls' | 'iframe' | 'unsupported' | 'invalid';

function detectStreamKind(rawUrl: string): { kind: StreamKind; isHttp: boolean } {
  try {
    const parsed = new URL(rawUrl.trim());
    const protocol = parsed.protocol.toLowerCase();
    const isHttp = protocol === 'http:' || protocol === 'https:';

    if (!isHttp) {
      if (
        protocol === 'rtsp:' ||
        protocol === 'rtsps:' ||
        protocol === 'rtmp:' ||
        protocol === 'rtmps:'
      ) {
        return { kind: 'unsupported', isHttp: false };
      }
      return { kind: 'invalid', isHttp: false };
    }

    const pathname = parsed.pathname.toLowerCase();
    if (/\.(mp4|webm|ogg|mov)$/.test(pathname)) {
      return { kind: 'video', isHttp: true };
    }
    if (/\.(mjpg|mjpeg)$/.test(pathname) || pathname.includes('/mjpeg')) {
      return { kind: 'mjpeg', isHttp: true };
    }
    if (/\.m3u8$/.test(pathname)) {
      return { kind: 'hls', isHttp: true };
    }

    return { kind: 'iframe', isHttp: true };
  } catch {
    return { kind: 'invalid', isHttp: false };
  }
}

interface LiveStreamCardProps {
  streamUrl?: string | null;
  deviceLabel: string;
  headerTitle?: React.ReactNode;
  headerSubtitle?: React.ReactNode;
  compact?: boolean;
}

export function LiveStreamCard({
  streamUrl,
  deviceLabel,
  headerTitle,
  headerSubtitle,
  compact = false,
}: LiveStreamCardProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [failedUrl, setFailedUrl] = useState('');

  const trimmedUrl = streamUrl?.trim() ?? '';
  const hasError = Boolean(trimmedUrl) && failedUrl === trimmedUrl;

  const { kind, isHttp } = useMemo(
    () => (trimmedUrl ? detectStreamKind(trimmedUrl) : { kind: 'invalid' as StreamKind, isHttp: false }),
    [trimmedUrl]
  );

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
    };
  }, []);

  const handleToggleFullscreen = async () => {
    const el = containerRef.current;
    if (!el) return;
    try {
      if (document.fullscreenElement === el) {
        await document.exitFullscreen();
      } else {
        await el.requestFullscreen();
      }
    } catch {
      toast.error('Fullscreen mode is not supported by this browser.');
    }
  };

  const handleCopyUrl = async () => {
    if (!trimmedUrl) return;
    try {
      await navigator.clipboard.writeText(trimmedUrl);
      toast.success('Stream URL copied.');
    } catch {
      toast.error('Unable to copy stream URL.');
    }
  };

  if (!trimmedUrl) {
    if (compact) {
      return (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-[10px] border border-dashed border-slate-300 bg-slate-50 px-4 text-center">
          <VideoOff className="h-7 w-7 text-slate-400" />
          <p className="text-sm font-semibold text-slate-600">No stream URL configured</p>
        </div>
      );
    }
    return (
      <div className="rounded-[12px] border border-[#E2E8F0] bg-white p-4">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
          <VideoOff className="h-4 w-4 text-slate-400" />
          Live Stream
        </div>
        <p className="mt-2 text-xs text-slate-500">No stream URL configured for this device.</p>
      </div>
    );
  }

  const canRenderPlayer =
    (kind === 'video' || kind === 'mjpeg' || kind === 'hls' || kind === 'iframe') && !hasError;

  return (
    <div
      ref={containerRef}
      className={`overflow-hidden border border-[#E2E8F0] bg-white shadow-xs ${
        isFullscreen ? 'flex h-screen w-screen flex-col rounded-none border-0 bg-[#0B1220]' : 'rounded-[12px]'
      }`}
    >
      <div
        className={`flex items-center justify-between border-b ${
          compact && !isFullscreen
            ? 'flex-nowrap gap-1.5 px-2.5 py-2'
            : 'flex-wrap gap-2 px-4 py-3'
        } ${
          isFullscreen
            ? 'border-white/10 bg-[#0F172A] text-white'
            : 'border-[#E2E8F0] bg-white text-slate-900'
        }`}
      >
        <div className="flex items-center gap-2 min-w-0">
          {(!compact || isFullscreen) && (
            <span
              className={`inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] ${
                isFullscreen ? 'bg-emerald-500/20 text-emerald-300' : 'bg-emerald-50 text-[#123B32]'
              }`}
            >
              <Video className="h-4 w-4" />
            </span>
          )}
          <div className="min-w-0">
            <div className="flex items-center gap-2 min-w-0">
              {(!compact || isFullscreen) && (
                <h3 className="truncate text-sm font-bold tracking-tight">
                  {headerTitle ?? 'Live Stream'}
                </h3>
              )}
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold ${
                  canRenderPlayer
                    ? isFullscreen
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-emerald-50 text-emerald-700'
                    : isFullscreen
                    ? 'bg-white/10 text-slate-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                {canRenderPlayer && <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 animate-pulse" />}
                {canRenderPlayer ? 'Live' : 'Unavailable'}
              </span>
            </div>
            {(!compact || isFullscreen) && headerSubtitle && (
              <div className={`mt-0.5 text-xs ${isFullscreen ? 'text-slate-300' : 'text-slate-600'}`}>
                {headerSubtitle}
              </div>
            )}
          </div>
        </div>

        <div className={`flex items-center shrink-0 ${compact && !isFullscreen ? 'flex-nowrap gap-1' : 'flex-wrap gap-2'}`}>
          <Button
            type="button"
            size="sm"
            variant={isFullscreen ? 'secondary' : 'outline'}
            className={compact && !isFullscreen ? 'h-8 w-8 p-0' : undefined}
            onClick={() => void handleCopyUrl()}
            title="Copy stream URL"
          >
            <Copy className="h-3.5 w-3.5" />
            {!compact && 'Copy URL'}
          </Button>
          {isHttp && (
            <Button
              asChild
              size="sm"
              variant={isFullscreen ? 'secondary' : 'outline'}
              className={compact && !isFullscreen ? 'h-8 w-8 p-0' : undefined}
              title="Open stream in new tab"
            >
              <a href={trimmedUrl} target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-3.5 w-3.5" />
                {!compact && 'Open'}
              </a>
            </Button>
          )}
          <Button
            type="button"
            size="sm"
            className={compact && !isFullscreen ? 'h-8 w-8 p-0' : undefined}
            onClick={() => void handleToggleFullscreen()}
            title={isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          >
            {isFullscreen ? (
              <>
                <Minimize2 className="h-3.5 w-3.5" />
                Exit Fullscreen
              </>
            ) : (
              <>
                <Maximize2 className="h-3.5 w-3.5" />
                {!compact && 'Fullscreen'}
              </>
            )}
          </Button>
        </div>
      </div>

      <div
        className={`relative w-full bg-[#0B1220] ${
          isFullscreen ? 'flex-1 min-h-0' : 'aspect-video max-h-[520px]'
        }`}
      >
        {kind === 'video' && !hasError && (
          <video
            src={trimmedUrl}
            controls
            autoPlay
            muted
            playsInline
            className="h-full w-full object-contain"
            onError={() => setFailedUrl(trimmedUrl)}
          />
        )}

        {kind === 'hls' && !hasError && (
          <video
            src={trimmedUrl}
            controls
            autoPlay
            muted
            playsInline
            className="h-full w-full object-contain"
            onError={() => setFailedUrl(trimmedUrl)}
          />
        )}

        {kind === 'mjpeg' && !hasError && (
          <img
            src={trimmedUrl}
            alt={`Live stream for ${deviceLabel}`}
            className="h-full w-full object-contain"
            onError={() => setFailedUrl(trimmedUrl)}
          />
        )}

        {kind === 'iframe' && !hasError && (
          <iframe
            src={trimmedUrl}
            title={`Live stream for ${deviceLabel}`}
            allow="autoplay; fullscreen; picture-in-picture"
            allowFullScreen
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            className="h-full w-full border-0 bg-[#0B1220]"
            onError={() => setFailedUrl(trimmedUrl)}
          />
        )}

        {(kind === 'unsupported' || kind === 'invalid' || hasError) && (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 px-6 text-center text-slate-200">
            <VideoOff className="h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold">
              {kind === 'unsupported'
                ? 'In-browser playback is not supported for this protocol'
                : kind === 'invalid'
                ? 'Invalid stream URL'
                : 'Unable to play live stream right now'}
            </p>
            <p className="max-w-lg font-mono text-xs text-slate-400 break-all">{trimmedUrl}</p>
          </div>
        )}
      </div>

      {!isFullscreen && !compact && (
        <div className="flex items-center justify-between gap-2 border-t border-[#E2E8F0] bg-[#F8FAFC] px-4 py-2">
          <p className="truncate font-mono text-xs font-medium text-slate-700" title={trimmedUrl}>
            {trimmedUrl}
          </p>
        </div>
      )}
    </div>
  );
}
