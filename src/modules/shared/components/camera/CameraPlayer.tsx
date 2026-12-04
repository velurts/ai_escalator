import { useEffect, useState } from 'react';
import { AlertCircle, Camera as CameraIcon, Eye, Maximize2, RefreshCw, VideoOff } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { isMockMode } from '@/modules/shared/services/providers/dataProvider';
import type { AIProcessingStatus, CameraConnectionStatus, LiveStreamInfo } from '@/modules/shared/types';
import { cn } from '@/modules/shared/utils/cn';

interface CameraPlayerProps {
  cameraName: string;
  location?: string;
  streamUrl?: string;
  playbackFormat?: LiveStreamInfo['playbackFormat'];
  connectionStatus: CameraConnectionStatus;
  aiProcessingStatus: AIProcessingStatus;
  aiOverlayEnabled?: boolean;
  detectedBoxes?: LiveStreamInfo['detectedBoxes'];
  isLoading?: boolean;
  isError?: boolean;
  onRetry?: () => void;
  onFullscreen?: () => void;
  compact?: boolean;
}

export function CameraPlayer({
  cameraName,
  location,
  streamUrl,
  playbackFormat = 'hls',
  connectionStatus,
  aiProcessingStatus,
  aiOverlayEnabled = true,
  detectedBoxes = [],
  isLoading = false,
  isError = false,
  onRetry,
  onFullscreen,
  compact = false,
}: CameraPlayerProps) {
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString());
  const [videoError, setVideoError] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setClock(new Date().toLocaleTimeString());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const isMockStream = isMockMode() || !streamUrl || streamUrl.startsWith('stream://');
  const isUnsupportedFormat = playbackFormat === 'unsupported' || streamUrl?.startsWith('rtsp://');

  return (
    <div
      className={cn(
        'relative flex flex-col overflow-hidden rounded-[10px] border border-slate-800 bg-slate-950 text-white',
        compact ? 'aspect-video' : 'aspect-video min-h-[260px]'
      )}
    >
      {/* Top HUD */}
      <div className="z-10 flex items-center justify-between gap-2 bg-gradient-to-b from-black/80 to-transparent px-3 py-2 text-xs">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className={cn(
              'h-2 w-2 shrink-0 rounded-full',
              connectionStatus === 'Online'
                ? 'bg-emerald-400 animate-pulse'
                : connectionStatus === 'Connecting'
                ? 'bg-amber-400 animate-pulse'
                : 'bg-red-500'
            )}
          />
          <span className="truncate font-semibold">{cameraName}</span>
          {location && !compact && (
            <span className="hidden truncate text-slate-300 sm:inline">â€¢ {location}</span>
          )}
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-mono text-[11px] text-slate-300">{clock}</span>
          {onFullscreen && (
            <button
              type="button"
              onClick={onFullscreen}
              className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer"
              title="Fullscreen"
            >
              <Maximize2 className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Main Viewport */}
      <div className="relative flex flex-1 items-center justify-center overflow-hidden">
        {isLoading ? (
          <div className="flex flex-col items-center gap-2 text-slate-300">
            <RefreshCw className="h-6 w-6 animate-spin text-[#16A36A]" />
            <span className="text-xs">Establishing stream connection...</span>
          </div>
        ) : isError || connectionStatus === 'Offline' ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <VideoOff className="h-8 w-8 text-red-400" />
            <p className="text-xs font-medium text-slate-200">
              {connectionStatus === 'Offline'
                ? 'Camera is currently offline'
                : 'Live video stream is unavailable'}
            </p>
            <p className="text-[11px] text-slate-400">
              Check camera power or R&D edge relay connectivity.
            </p>
            {onRetry && (
              <Button size="sm" variant="outline" onClick={onRetry} className="mt-1 h-7 text-xs">
                <RefreshCw className="h-3 w-3" />
                Retry Stream
              </Button>
            )}
          </div>
        ) : connectionStatus === 'Connecting' ? (
          <div className="flex flex-col items-center gap-2 text-amber-300">
            <RefreshCw className="h-6 w-6 animate-spin" />
            <span className="text-xs">Negotiating media stream...</span>
          </div>
        ) : isUnsupportedFormat || videoError ? (
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <AlertCircle className="h-7 w-7 text-amber-400" />
            <p className="text-xs font-medium text-slate-200">
              Unsupported browser playback format ({playbackFormat.toUpperCase()})
            </p>
            <p className="max-w-xs text-[11px] text-slate-400">
              Direct RTSP or proprietary streams require HLS/WebRTC transcoding from the backend media gateway.
            </p>
            {onRetry && (
              <Button size="sm" variant="outline" onClick={onRetry} className="mt-1 h-7 text-xs">
                Retry
              </Button>
            )}
          </div>
        ) : isMockStream ? (
          /* Mock Preview Canvas */
          <div className="relative h-full w-full bg-[radial-gradient(ellipse_at_center,_#1e293b_0%,_#090d16_100%)]">
            {/* Subtle CCTV grid lines */}
            <div
              className="absolute inset-0 opacity-15"
              style={{
                backgroundImage:
                  'linear-gradient(to right, #64748b 1px, transparent 1px), linear-gradient(to bottom, #64748b 1px, transparent 1px)',
                backgroundSize: '40px 40px',
              }}
            />
            <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400">
              <CameraIcon className="h-8 w-8 text-slate-500/70 mb-1.5" />
              <span className="text-[11px] font-medium tracking-wider uppercase text-slate-400">
                Mock Live Feed â€¢ {playbackFormat.toUpperCase()}
              </span>
              <span className="mt-0.5 font-mono text-[10px] text-slate-500">{streamUrl}</span>
            </div>

            {/* AI Detection Overlay */}
            {aiOverlayEnabled &&
              aiProcessingStatus === 'Processing' &&
              detectedBoxes.map((box) => (
                <div
                  key={box.id}
                  className="absolute rounded border-2 border-[#16A36A] bg-[#16A36A]/10"
                  style={{
                    left: `${box.x}%`,
                    top: `${box.y}%`,
                    width: `${box.width}%`,
                    height: `${box.height}%`,
                  }}
                >
                  <span className="inline-flex items-center gap-1 bg-[#16A36A] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    <Eye className="h-2.5 w-2.5" />
                    {box.label} ({Math.round(box.confidence * 100)}%)
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <video
            src={streamUrl}
            autoPlay
            muted
            playsInline
            controls
            onError={() => setVideoError(true)}
            className="h-full w-full object-cover"
          />
        )}
      </div>

      {/* Bottom Status Strip */}
      {!compact && (
        <div className="z-10 flex items-center justify-between gap-2 bg-black/75 px-3 py-1.5 text-[11px] text-slate-300">
          <div className="flex items-center gap-2">
            <StatusBadge status={connectionStatus} className="py-0 text-[10px]" />
            <StatusBadge status={aiProcessingStatus} className="py-0 text-[10px]" />
          </div>
          {/* <span className="font-mono text-[10px] text-slate-400">
            AI Overlay: {aiOverlayEnabled ? 'ON' : 'OFF'}
          </span> */}
        </div>
      )}
    </div>
  );
}
