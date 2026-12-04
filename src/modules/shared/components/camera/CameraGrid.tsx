import { CameraCard } from './CameraCard';
import { EmptyState } from '@/modules/shared/components/common/EmptyState';
import type { GridLayoutMode } from '@/redux/slices/cameraViewSlice';
import type { Camera } from '@/modules/shared/types';
import { cn } from '@/modules/shared/utils/cn';

interface CameraGridProps {
  cameras: Camera[];
  layout: GridLayoutMode;
  aiOverlayEnabled?: boolean;
  onViewDetails?: (camera: Camera) => void;
  onFullscreen?: (camera: Camera) => void;
}

const GRID_CLASS_MAP: Record<GridLayoutMode, string> = {
  '1': 'grid-cols-1',
  '4': 'grid-cols-1 md:grid-cols-3',
  '9': 'grid-cols-1 md:grid-cols-3 lg:grid-cols-3',
  '16': 'grid-cols-1 sm:grid-cols-3 lg:grid-cols-4',
};

export function CameraGrid({
  cameras,
  layout,
  aiOverlayEnabled = true,
  onViewDetails,
  onFullscreen,
}: CameraGridProps) {
  if (!cameras.length) {
    return (
      <EmptyState
        title="No cameras match the current filters"
        description="Select a different organization, site, or search query to view camera feeds."
      />
    );
  }

  const maxCount = Number(layout);
  const visibleCameras = cameras.slice(0, maxCount);

  return (
    <div className={cn('grid gap-4', GRID_CLASS_MAP[layout])}>
      {visibleCameras.map((camera) => (
        <CameraCard
          key={camera.id}
          camera={camera}
          aiOverlayEnabled={aiOverlayEnabled}
          onViewDetails={onViewDetails}
          onFullscreen={onFullscreen}
          compact={layout === '9' || layout === '16'}
        />
      ))}
    </div>
  );
}
