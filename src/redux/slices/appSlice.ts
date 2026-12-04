import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { EquipmentTypeFilter } from '@/modules/shared/types';

interface AppState {
  currentOrganizationId: string;
  currentSiteId: string;
  selectedEquipmentType: EquipmentTypeFilter;
  pollingEnabled: boolean;
}

const initialState: AppState = {
  currentOrganizationId: 'ALL',
  currentSiteId: 'ALL',
  selectedEquipmentType: 'ALL',
  pollingEnabled: true,
};

const appSlice = createSlice({
  name: 'app',
  initialState,
  reducers: {
    setCurrentOrganizationId(state, action: PayloadAction<string>) {
      state.currentOrganizationId = action.payload;
      state.currentSiteId = 'ALL';
    },
    setCurrentSiteId(state, action: PayloadAction<string>) {
      state.currentSiteId = action.payload;
    },
    setSelectedEquipmentType(state, action: PayloadAction<EquipmentTypeFilter>) {
      state.selectedEquipmentType = action.payload;
    },
    setPollingEnabled(state, action: PayloadAction<boolean>) {
      state.pollingEnabled = action.payload;
    },
  },
});

export const {
  setCurrentOrganizationId,
  setCurrentSiteId,
  setSelectedEquipmentType,
  setPollingEnabled,
} = appSlice.actions;
export default appSlice.reducer;
