import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export type GridLayoutMode = '1' | '4' | '9' | '16';

interface CameraViewState {
  gridLayout: GridLayoutMode;
  selectedCameraIds: string[];
  focusedCameraId: string | null;
  showAiOverlay: boolean;
}

const initialState: CameraViewState = {
  gridLayout: '4',
  selectedCameraIds: [],
  focusedCameraId: null,
  showAiOverlay: true,
};

const cameraViewSlice = createSlice({
  name: 'cameraView',
  initialState,
  reducers: {
    setGridLayout(state, action: PayloadAction<GridLayoutMode>) {
      state.gridLayout = action.payload;
    },
    setSelectedCameraIds(state, action: PayloadAction<string[]>) {
      state.selectedCameraIds = action.payload;
    },
    toggleSelectedCamera(state, action: PayloadAction<string>) {
      const id = action.payload;
      if (state.selectedCameraIds.includes(id)) {
        state.selectedCameraIds = state.selectedCameraIds.filter((c) => c !== id);
      } else {
        state.selectedCameraIds.push(id);
      }
    },
    setFocusedCameraId(state, action: PayloadAction<string | null>) {
      state.focusedCameraId = action.payload;
    },
    setShowAiOverlay(state, action: PayloadAction<boolean>) {
      state.showAiOverlay = action.payload;
    },
  },
});

export const {
  setGridLayout,
  setSelectedCameraIds,
  toggleSelectedCamera,
  setFocusedCameraId,
  setShowAiOverlay,
} = cameraViewSlice.actions;
export default cameraViewSlice.reducer;
