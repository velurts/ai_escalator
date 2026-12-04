import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface AppState {
  currentOrganizationId: string;
  currentSiteId: string;
  pollingEnabled: boolean;
}

const initialState: AppState = {
  currentOrganizationId: 'ALL',
  currentSiteId: 'ALL',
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
    setPollingEnabled(state, action: PayloadAction<boolean>) {
      state.pollingEnabled = action.payload;
    },
  },
});

export const { setCurrentOrganizationId, setCurrentSiteId, setPollingEnabled } = appSlice.actions;
export default appSlice.reducer;
