import { Label } from '@/modules/shared/components/ui/label';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import type { Device, PlaceRecord, UserAccessType } from '@/modules/shared/types';

interface UserAccessFieldsProps {
  accessType: UserAccessType;
  onAccessTypeChange: (next: UserAccessType) => void;
  selectedPlaceIds: string[];
  onTogglePlace: (placeId: string) => void;
  selectedDeviceIds: string[];
  onToggleDevice: (deviceId: string) => void;
  places: PlaceRecord[];
  assignedDevices: Device[];
  isLoading?: boolean;
  hasOrganization?: boolean;
  radioGroupName: string;
}

export function UserAccessFields({
  accessType,
  onAccessTypeChange,
  selectedPlaceIds,
  onTogglePlace,
  selectedDeviceIds,
  onToggleDevice,
  places,
  assignedDevices,
  isLoading = false,
  hasOrganization = true,
  radioGroupName,
}: UserAccessFieldsProps) {
  const isSelectedMode = accessType === 'SELECTED';
  const isEmptySelection = selectedPlaceIds.length === 0 && selectedDeviceIds.length === 0;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <label
          className={`flex items-center gap-3 rounded-[10px] border p-3.5 cursor-pointer transition ${
            accessType === 'ALL'
              ? 'border-[#123B32] bg-emerald-50/50'
              : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
          }`}
        >
          <input
            type="radio"
            name={radioGroupName}
            checked={accessType === 'ALL'}
            onChange={() => onAccessTypeChange('ALL')}
            className="accent-[#123B32]"
          />
          <span className="text-[15px] font-semibold text-slate-900">All locations and devices</span>
        </label>

        <label
          className={`flex items-center gap-3 rounded-[10px] border p-3.5 cursor-pointer transition ${
            isSelectedMode
              ? 'border-[#123B32] bg-emerald-50/50'
              : 'border-[#E2E8F0] bg-white hover:bg-slate-50'
          }`}
        >
          <input
            type="radio"
            name={radioGroupName}
            checked={isSelectedMode}
            onChange={() => onAccessTypeChange('SELECTED')}
            className="accent-[#123B32]"
          />
          <span className="text-[15px] font-semibold text-slate-900">Selected only</span>
        </label>
      </div>

      <div
        className="collapse-panel"
        data-open={isSelectedMode}
        aria-hidden={!isSelectedMode}
        inert={!isSelectedMode ? true : undefined}
      >
        <div className="collapse-panel-inner">
          <div className="space-y-4">
            {!hasOrganization ? (
              <p className="rounded-[8px] border border-dashed border-[#CBD5E1] p-3 text-[14px] font-medium text-slate-600 animate-card-enter">
                Select an organization to choose locations and devices.
              </p>
            ) : isLoading ? (
              <LoadingSkeleton rows={4} />
            ) : (
              <>
                <div className="space-y-2 animate-card-enter">
                  <div className="flex items-center justify-between">
                    <Label className="text-[13px] font-bold uppercase tracking-wider text-slate-700">
                      Locations (Active)
                    </Label>
                    <span className="text-[13px] font-semibold text-slate-600">
                      {selectedPlaceIds.length} selected
                    </span>
                  </div>
                  {places.length === 0 ? (
                    <p className="rounded-[8px] border border-dashed border-[#CBD5E1] p-3 text-[14px] font-medium text-slate-600">
                      No active locations available in this organization.
                    </p>
                  ) : (
                    <div className="max-h-40 space-y-2 overflow-y-auto rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                      {places.map((place) => {
                        const checked = selectedPlaceIds.includes(place.id);
                        return (
                          <label
                            key={place.id}
                            className="flex items-center justify-between gap-2 text-[14px] cursor-pointer text-slate-900"
                          >
                            <span className="flex items-center gap-2.5">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => onTogglePlace(place.id)}
                                className="h-4 w-4 rounded border-slate-300"
                              />
                              <span className="font-medium">{place.name}</span>
                            </span>
                            <span className="rounded bg-slate-100 px-3 py-1 text-[13px] font-semibold text-slate-700">
                              {place.type}
                            </span>
                          </label>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="space-y-2 animate-card-enter">
                  <div className="flex items-center justify-between">
                    <Label className="text-[13px] font-bold uppercase tracking-wider text-slate-700">
                      Devices (Grouped by Location)
                    </Label>
                    <span className="text-[13px] font-semibold text-slate-600">
                      {selectedDeviceIds.length} selected
                    </span>
                  </div>
                  {assignedDevices.length === 0 ? (
                    <p className="rounded-[8px] border border-dashed border-[#CBD5E1] p-3 text-[14px] font-medium text-slate-600">
                      No assigned devices available in this organization.
                    </p>
                  ) : (
                    <div className="max-h-48 space-y-3 overflow-y-auto rounded-[8px] border border-[#E2E8F0] bg-white p-3">
                      {places.map((place) => {
                        const placeDevices = assignedDevices.filter(
                          (d) => d.currentAssignment?.place.id === place.id
                        );
                        if (placeDevices.length === 0) return null;
                        const placeSelected = selectedPlaceIds.includes(place.id);
                        return (
                          <div key={place.id} className="space-y-1.5">
                            <p className="text-[14px] font-bold text-slate-800">
                              {place.name}
                              {placeSelected && (
                                <span className="ml-1.5 font-medium text-[#123B32]">
                                  (All devices granted via location)
                                </span>
                              )}
                            </p>
                            <div className="space-y-2 pl-3">
                              {placeDevices.map((dev) => {
                                const checked = placeSelected || selectedDeviceIds.includes(dev.id);
                                return (
                                  <label
                                    key={dev.id}
                                    className={`flex items-center justify-between gap-2 text-[14px] ${
                                      placeSelected
                                        ? 'cursor-not-allowed text-slate-600'
                                        : 'cursor-pointer text-slate-900'
                                    }`}
                                  >
                                    <span className="flex items-center gap-2.5">
                                      <input
                                        type="checkbox"
                                        checked={checked}
                                        disabled={placeSelected}
                                        onChange={() => onToggleDevice(dev.id)}
                                        className="h-4 w-4 rounded border-slate-300"
                                      />
                                      <span className="font-medium">{dev.name || dev.serialNo}</span>
                                    </span>
                                    <span className="font-mono text-[13px] text-slate-600">
                                      {dev.serialNo}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>

                <div className="collapse-panel" data-open={isEmptySelection}>
                  <div className="collapse-panel-inner">
                    <p className="text-[13px] font-medium text-amber-800 bg-amber-50 border border-amber-200 rounded-[8px] px-3 py-2">
                      Warning: Saving Selected access with no locations or devices checked means{' '}
                      <strong>this user will see nothing.</strong>
                    </p>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
