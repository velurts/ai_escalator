import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

interface NotificationPreferencesState {
  emailAlerts: boolean;
  criticalPushAlerts: boolean;
  soundEnabled: boolean;
}

const initialState: NotificationPreferencesState = {
  emailAlerts: true,
  criticalPushAlerts: true,
  soundEnabled: false,
};

const notificationSlice = createSlice({
  name: 'notification',
  initialState,
  reducers: {
    updateNotificationPreferences(
      state,
      action: PayloadAction<Partial<NotificationPreferencesState>>
    ) {
      return { ...state, ...action.payload };
    },
  },
});

export const { updateNotificationPreferences } = notificationSlice.actions;
export default notificationSlice.reducer;
