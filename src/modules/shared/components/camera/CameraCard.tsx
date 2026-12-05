import { Eye, MapPin } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import { Card } from '@/modules/shared/components/ui/card';
import { StatusBadge } from '@/modules/shared/components/common/StatusBadge';
import { CameraPlayer } from './CameraPlayer';
import type { Camera } from '@/modules/shared/types';

interface CameraCardProps {
  camera: Camera;
  aiOverlayEnabled?: boolean;
  onViewDetails?: (camera: Camera) => void;
  onFullscreen?: (camera: Camera) => void;
  compact?: boolean;
}

export function CameraCard({
  camera,
  aiOverlayEnabled = true,
  onViewDetails,
  onFullscreen,
  compact = false,
}: CameraCardProps) {
  return (
    <Card className="overflow-hidden flex flex-col">
      <CameraPlayer
        cameraName={camera.name}
        location={camera.location}
        streamUrl={camera.streamReference}
        playbackFormat={camera.streamFormat === 'rtsp-proxy' ? 'unsupported' : camera.streamFormat}
        connectionStatus={camera.connectionStatus}
        aiProcessingStatus={camera.aiProcessingStatus}
        aiOverlayEnabled={aiOverlayEnabled}
        detectedBoxes={
          camera.connectionStatus === 'Online' && camera.aiProcessingStatus === 'Processing'
            ? [
                {
                  id: 'zone-1',
                  label: 'AI Active',
                  confidence: 0.95,
                  x: 20,
                  y: 24,
                  width: 45,
                  height: 50,
                },
              ]
            : []
        }
        onFullscreen={onFullscreen ? () => onFullscreen(camera) : undefined}
        compact={compact}
      />
      <div className="flex flex-col gap-2 p-3.5">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <h4 className="truncate text-sm font-semibold text-slate-900">{camera.name}</h4>
            <p className="truncate text-xs text-slate-500">{camera.siteName}</p>
          </div>
          <StatusBadge status={camera.connectionStatus} />
        </div>
        <div className="flex items-center gap-1.5 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" />
          <span className="truncate">{camera.location}</span>
        </div>
        <div className="mt-1 flex items-center justify-between border-t border-[#E2E8F0] pt-2.5">
          <span className="text-[11px] font-medium text-slate-500">
            AI: <span className="text-slate-700">{camera.aiProcessingStatus}</span>
          </span>
          {onViewDetails && (
            <Button
              variant="ghost"
              size="sm"
              className="h-7 px-2 text-xs text-[#123B32] hover:bg-emerald-50"
              onClick={() => onViewDetails(camera)}
            >
              <Eye className="h-3.5 w-3.5" />
              View Details
            </Button>
          )}
        </div>
      </div>
    </Card>
  );
}
