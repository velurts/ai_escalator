import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface FilterState {
  globalSearch: string;
  organizationId: string;
  siteId: string;
  severity: string;
  startDate: string;
  endDate: string;
}

const initialState: FilterState = {
  globalSearch: '',
  organizationId: 'ALL',
  siteId: 'ALL',
  severity: 'ALL',
  startDate: '',
  endDate: '',
};

const filterSlice = createSlice({
  name: 'filter',
  initialState,
  reducers: {
    setGlobalSearch(state, action: PayloadAction<string>) {
      state.globalSearch = action.payload;
    },
    setFilterOrganization(state, action: PayloadAction<string>) {
      state.organizationId = action.payload;
      state.siteId = 'ALL';
    },
    setFilterSite(state, action: PayloadAction<string>) {
      state.siteId = action.payload;
    },
    setFilterSeverity(state, action: PayloadAction<string>) {
      state.severity = action.payload;
    },
    setDateRange(state, action: PayloadAction<{ startDate: string; endDate: string }>) {
      state.startDate = action.payload.startDate;
      state.endDate = action.payload.endDate;
    },
    resetFilters() {
      return initialState;
    },
  },
});

export const {
  setGlobalSearch,
  setFilterOrganization,
  setFilterSite,
  setFilterSeverity,
  setDateRange,
  resetFilters,
} = filterSlice.actions;
export default filterSlice.reducer;
