import { useState } from 'react';
import { Crosshair, Loader2, MapPin, Minus, Plus, Search } from 'lucide-react';
import { Button } from '@/modules/shared/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/modules/shared/components/ui/dialog';
import { Input } from '@/modules/shared/components/ui/input';

export interface PickedLocationDetails {
  address: string;
  city?: string;
  state?: string;
  country?: string;
  lat: number;
  lng: number;
}

interface LocationPickerInputProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onSelectDetails?: (details: PickedLocationDetails) => void;
  placeholder?: string;
}

// Slippy map Web Mercator helpers
function lngToTileX(lng: number, zoom: number): number {
  return ((lng + 180) / 360) * Math.pow(2, zoom);
}

function latToTileY(lat: number, zoom: number): number {
  const rad = (lat * Math.PI) / 180;
  return (
    ((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) *
    Math.pow(2, zoom)
  );
}

function tileXToLng(x: number, zoom: number): number {
  return (x / Math.pow(2, zoom)) * 360 - 180;
}

function tileYToLat(y: number, zoom: number): number {
  const n = Math.PI - (2 * Math.PI * y) / Math.pow(2, zoom);
  return (180 / Math.PI) * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n)));
}

const DEFAULT_LAT = 13.0827; // Chennai default center
const DEFAULT_LNG = 80.2707;

export function LocationPickerInput({
  id,
  value,
  onChange,
  onSelectDetails,
  placeholder = 'Enter or pick location on map...',
}: LocationPickerInputProps) {
  const [mapOpen, setMapOpen] = useState(false);
  const [zoom, setZoom] = useState(13);
  const [center, setCenter] = useState({ lat: DEFAULT_LAT, lng: DEFAULT_LNG });
  const [pin, setPin] = useState<{ lat: number; lng: number }>({
    lat: DEFAULT_LAT,
    lng: DEFAULT_LNG,
  });
  const [resolvedAddress, setResolvedAddress] = useState(value);
  const [resolvedMeta, setResolvedMeta] = useState<{
    city?: string;
    state?: string;
    country?: string;
  }>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [geocoding, setGeocoding] = useState(false);

  const reverseGeocode = async (lat: number, lng: number) => {
    setGeocoding(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}`
      );
      if (res.ok) {
        const data = (await res.json()) as {
          display_name?: string;
          address?: {
            city?: string;
            town?: string;
            village?: string;
            state?: string;
            country?: string;
          };
        };
        const label =
          data.display_name ?? `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
        setResolvedAddress(label);
        setResolvedMeta({
          city: data.address?.city ?? data.address?.town ?? data.address?.village,
          state: data.address?.state,
          country: data.address?.country,
        });
      } else {
        setResolvedAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
      }
    } catch {
      setResolvedAddress(`${lat.toFixed(5)}, ${lng.toFixed(5)}`);
    } finally {
      setGeocoding(false);
    }
  };

  const handleSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearching(true);
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(q)}`
      );
      if (res.ok) {
        const items = (await res.json()) as Array<{
          lat: string;
          lon: string;
          display_name: string;
        }>;
        if (items.length > 0) {
          const lat = Number(items[0].lat);
          const lng = Number(items[0].lon);
          setCenter({ lat, lng });
          setPin({ lat, lng });
          setZoom(14);
          void reverseGeocode(lat, lng);
        }
      }
    } finally {
      setSearching(false);
    }
  };

  const handleUseCurrentLocation = () => {
    if (!navigator.geolocation) return;
    setGeocoding(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        setCenter({ lat, lng });
        setPin({ lat, lng });
        setZoom(15);
        void reverseGeocode(lat, lng);
      },
      () => {
        setGeocoding(false);
      }
    );
  };

  const handleMapClick = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickY = e.clientY - rect.top;

    const centerTileX = lngToTileX(center.lng, zoom);
    const centerTileY = latToTileY(center.lat, zoom);

    const tileSize = 256;
    const dxTiles = (clickX - rect.width / 2) / tileSize;
    const dyTiles = (clickY - rect.height / 2) / tileSize;

    const clickedLng = tileXToLng(centerTileX + dxTiles, zoom);
    const clickedLat = tileYToLat(centerTileY + dyTiles, zoom);

    setPin({ lat: clickedLat, lng: clickedLng });
    void reverseGeocode(clickedLat, clickedLng);
  };

  const confirmSelection = () => {
    const finalAddress = resolvedAddress.trim() || `${pin.lat.toFixed(5)}, ${pin.lng.toFixed(5)}`;
    onChange(finalAddress);
    onSelectDetails?.({
      address: finalAddress,
      city: resolvedMeta.city,
      state: resolvedMeta.state,
      country: resolvedMeta.country,
      lat: pin.lat,
      lng: pin.lng,
    });
    setMapOpen(false);
  };

  // Compute 3x3 tile grid around center
  const centerTileX = lngToTileX(center.lng, zoom);
  const centerTileY = latToTileY(center.lat, zoom);
  const baseTileX = Math.floor(centerTileX);
  const baseTileY = Math.floor(centerTileY);
  const offsetX = (centerTileX - baseTileX) * 256;
  const offsetY = (centerTileY - baseTileY) * 256;

  // Pin position relative to map container center
  const pinTileX = lngToTileX(pin.lng, zoom);
  const pinTileY = latToTileY(pin.lat, zoom);
  const pinDx = (pinTileX - centerTileX) * 256;
  const pinDy = (pinTileY - centerTileY) * 256;

  const maxTile = Math.pow(2, zoom);

  return (
    <>
      <div className="flex items-center gap-2">
        <Input
          id={id}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="flex-1"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => {
            setResolvedAddress(value);
            setMapOpen(true);
          }}
          className="h-9 shrink-0 gap-1.5 border-emerald-200 text-[#123B32] hover:bg-emerald-50"
          title="Pick location on map"
        >
          <MapPin className="h-3.5 w-3.5 text-[#16A36A]" />
          Map
        </Button>
      </div>

      <Dialog open={mapOpen} onOpenChange={setMapOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Point Location on Map</DialogTitle>
          </DialogHeader>

          <div className="space-y-3">
            {/* Search + GPS */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleSearch();
                    }
                  }}
                  placeholder="Search city, street, or landmark..."
                  className="pl-9"
                />
              </div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => void handleSearch()}
                disabled={searching}
              >
                {searching ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Search'}
              </Button>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleUseCurrentLocation}
                title="Use current GPS location"
              >
                <Crosshair className="h-4 w-4 text-[#16A36A]" />
                My Location
              </Button>
            </div>

            {/* Interactive OpenStreetMap Tile Viewport */}
            <div
              onClick={handleMapClick}
              className="relative h-72 w-full overflow-hidden rounded-xl border border-slate-200 bg-slate-100 cursor-crosshair select-none"
            >
              <div
                className="pointer-events-none absolute left-1/2 top-1/2"
                style={{
                  transform: `translate(${-offsetX}px, ${-offsetY}px)`,
                }}
              >
                {[-1, 0, 1].map((dy) =>
                  [-1, 0, 1].map((dx) => {
                    const tx = (((baseTileX + dx) % maxTile) + maxTile) % maxTile;
                    const ty = baseTileY + dy;
                    if (ty < 0 || ty >= maxTile) return null;
                    return (
                      <img
                        key={`${zoom}-${tx}-${ty}`}
                        src={`https://tile.openstreetmap.org/${zoom}/${tx}/${ty}.png`}
                        alt=""
                        draggable={false}
                        className="absolute h-[256px] w-[256px] max-w-none"
                        style={{
                          left: `${dx * 256}px`,
                          top: `${dy * 256}px`,
                        }}
                      />
                    );
                  })
                )}
              </div>

              {/* Dropped Pin */}
              <div
                className="pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full"
                style={{
                  transform: `translate(calc(-50% + ${pinDx}px), calc(-100% + ${pinDy}px))`,
                }}
              >
                <div className="flex flex-col items-center">
                  <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#16A36A] text-white shadow-lg ring-2 ring-white">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div className="h-2 w-0.5 bg-[#123B32]" />
                </div>
              </div>

              {/* Zoom Controls */}
              <div
                className="absolute right-3 top-3 flex flex-col gap-1 rounded-lg border border-slate-200 bg-white/95 p-1 shadow-sm"
                onClick={(e) => e.stopPropagation()}
              >
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(18, z + 1))}
                  className="flex h-7 w-7 items-center justify-center rounded hover:bg-slate-100 text-slate-700"
                  aria-label="Zoom in"
                >
                  <Plus className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(3, z - 1))}
                  className="flex h-7 w-7 items-center justify-center rounded hover:bg-slate-100 text-slate-700"
                  aria-label="Zoom out"
                >
                  <Minus className="h-4 w-4" />
                </button>
              </div>

              {/* Coordinates Badge */}
              <div className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-white/90 px-2.5 py-1 text-[11px] font-mono text-slate-700 shadow-xs">
                {pin.lat.toFixed(5)}, {pin.lng.toFixed(5)} · Click anywhere on map to point
              </div>
            </div>

            {/* Selected Location Preview */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-slate-600">
                Selected Location {geocoding && '(resolving address...)'}
              </p>
              <Input
                value={resolvedAddress}
                onChange={(e) => setResolvedAddress(e.target.value)}
                placeholder="Resolved address..."
              />
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setMapOpen(false)}>
              Cancel
            </Button>
            <Button type="button" onClick={confirmSelection} disabled={geocoding}>
              Use This Location
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
