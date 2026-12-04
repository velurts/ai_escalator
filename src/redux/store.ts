import { configureStore } from '@reduxjs/toolkit';
import authReducer from './slices/authSlice';
import appReducer from './slices/appSlice';
import uiReducer from './slices/uiSlice';
import filterReducer from './slices/filterSlice';
import notificationReducer from './slices/notificationSlice';
import cameraViewReducer from './slices/cameraViewSlice';

export const store = configureStore({
  reducer: {
    auth: authReducer,
    app: appReducer,
    ui: uiReducer,
    filter: filterReducer,
    notification: notificationReducer,
    cameraView: cameraViewReducer,
  },
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
