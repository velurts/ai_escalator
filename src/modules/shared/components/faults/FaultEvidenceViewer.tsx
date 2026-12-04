import { useEffect, useState } from 'react';
import { AlertCircle, Camera as CameraIcon, Image as ImageIcon, Pause, Play, RotateCcw, Video } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/modules/shared/components/ui/tabs';
import type { Fault } from '@/modules/shared/types';
import { formatDateTime, formatDuration } from '@/modules/shared/utils/formatters';

interface FaultEvidenceViewerProps {
  fault: Fault;
  defaultTab?: 'video' | 'snapshot';
}

export function FaultEvidenceViewer({
  fault,
  defaultTab = 'video',
}: FaultEvidenceViewerProps) {
  const [activeTab, setActiveTab] = useState<'video' | 'snapshot'>(defaultTab);
  const [isPlaying, setIsPlaying] = useState(true);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [videoError, setVideoError] = useState(false);

  const clipDuration = Math.max(5, Math.min(fault.durationSeconds || 30, 300));
  const hasRealVideo = Boolean(
    fault.evidenceVideoUrl &&
      (fault.evidenceVideoUrl.startsWith('http://') || fault.evidenceVideoUrl.startsWith('https://'))
  );
  const hasRealSnapshot = Boolean(
    fault.evidenceSnapshotUrl &&
      (fault.evidenceSnapshotUrl.startsWith('http://') ||
        fault.evidenceSnapshotUrl.startsWith('https://'))
  );

  useEffect(() => {
    if (!isPlaying || hasRealVideo || activeTab !== 'video') return;
    const timer = setInterval(() => {
      setElapsedSeconds((prev) => (prev + 1 >= clipDuration ? 0 : prev + 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [isPlaying, hasRealVideo, activeTab, clipDuration]);

  return (
    <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'video' | 'snapshot')}>
      <TabsList>
        <TabsTrigger value="video" className="gap-1.5">
          <Video className="h-3.5 w-3.5" />
          Recorded Fault Video
        </TabsTrigger>
        <TabsTrigger value="snapshot" className="gap-1.5">
          <ImageIcon className="h-3.5 w-3.5" />
          Evidence Snapshot
        </TabsTrigger>
      </TabsList>

      <TabsContent value="video" className="mt-3">
        <div className="overflow-hidden rounded-[10px] border border-slate-800 bg-slate-950 text-white">
          {/* Top HUD */}
          <div className="flex items-center justify-between gap-2 bg-black/80 px-3 py-2 text-xs">
            <div className="flex items-center gap-2 min-w-0">
              <span className="h-2 w-2 shrink-0 rounded-full bg-red-500 animate-pulse" />
              <span className="font-semibold truncate">{fault.cameraName}</span>
              <span className="hidden text-slate-400 sm:inline font-mono">â€¢ {fault.eventId}</span>
            </div>
            <span className="shrink-0 font-mono text-[11px] text-slate-300">
              {formatDateTime(fault.detectionTimestamp)}
            </span>
          </div>

          {/* Video Viewport */}
          <div className="relative aspect-video w-full bg-[radial-gradient(ellipse_at_center,_#1e293b_0%,_#090d16_100%)]">
            {hasRealVideo && !videoError ? (
              <video
                src={fault.evidenceVideoUrl}
                controls
                autoPlay
                playsInline
                onError={() => setVideoError(true)}
                className="h-full w-full object-cover"
              />
            ) : videoError ? (
              <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
                <AlertCircle className="h-7 w-7 text-amber-400" />
                <p className="text-xs font-medium text-slate-200">
                  Unable to play recorded fault video clip.
                </p>
              </div>
            ) : (
              <>
                <div
                  className="absolute inset-0 opacity-15"
                  style={{
                    backgroundImage:
                      'linear-gradient(to right, #64748b 1px, transparent 1px), linear-gradient(to bottom, #64748b 1px, transparent 1px)',
                    backgroundSize: '40px 40px',
                  }}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-400 px-4 text-center">
                  <CameraIcon className="mb-1.5 h-8 w-8 text-slate-500/80" />
                  <p className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                    Recorded Fault Clip â€¢ {fault.eventCategory}
                  </p>
                  <p className="mt-0.5 font-mono text-[11px] text-slate-400">
                    {fault.evidenceVideoUrl || `archive://${fault.cameraId}/${fault.eventId}.mp4`}
                  </p>
                </div>

                {/* AI Fault Highlight Box */}
                <div className="absolute left-[22%] top-[24%] h-[48%] w-[46%] rounded border-2 border-[#16A36A] bg-[#16A36A]/10">
                  <span className="inline-block bg-[#123B32] px-1.5 py-0.5 text-[10px] font-semibold text-white">
                    {fault.eventName}
                  </span>
                </div>
              </>
            )}
          </div>

          {/* Mock Clip Scrubber Controls */}
          {(!hasRealVideo || videoError) && (
            <div className="flex items-center gap-3 bg-black/85 px-3 py-2 text-xs">
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-white hover:bg-white/10 hover:text-white"
                onClick={() => setIsPlaying((p) => !p)}
                title={isPlaying ? 'Pause' : 'Play'}
              >
                {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
              </Button>
              <Button
                type="button"
                size="icon"
                variant="ghost"
                className="h-7 w-7 text-white hover:bg-white/10 hover:text-white"
                onClick={() => {
                  setElapsedSeconds(0);
                  setIsPlaying(true);
                }}
                title="Replay clip"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
              <input
                type="range"
                min={0}
                max={clipDuration}
                value={elapsedSeconds}
                onChange={(e) => setElapsedSeconds(Number(e.target.value))}
                className="h-1.5 flex-1 cursor-pointer accent-[#16A36A]"
              />
              <span className="shrink-0 font-mono text-[11px] text-slate-300">
                {formatDuration(elapsedSeconds)} / {formatDuration(clipDuration)}
              </span>
            </div>
          )}
        </div>
      </TabsContent>

      <TabsContent value="snapshot" className="mt-3">
        <div className="overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-slate-950 text-white">
          <div className="flex items-center justify-between bg-black/80 px-3 py-2 text-xs">
            <span className="font-semibold">{fault.cameraName} â€¢ Snapshot</span>
          </div>
          <div className="relative aspect-video w-full bg-[radial-gradient(ellipse_at_center,_#1e293b_0%,_#090d16_100%)] flex items-center justify-center">
            {hasRealSnapshot ? (
              <img
                src={fault.evidenceSnapshotUrl}
                alt={fault.eventName}
                className="h-full w-full object-cover"
              />
            ) : (
              <div className="flex flex-col items-center justify-center px-4 text-center text-slate-400">
                <ImageIcon className="mb-2 h-8 w-8 text-slate-500" />
                <p className="text-xs font-medium text-slate-300">
                  Captured Frame at {formatDateTime(fault.detectionTimestamp)}
                </p>
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {fault.evidenceSnapshotUrl || `archive://${fault.cameraId}/${fault.eventId}.jpg`}
                </p>
              </div>
            )}
          </div>
        </div>
      </TabsContent>
    </Tabs>
  );
}
