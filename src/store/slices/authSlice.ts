import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthSession, User, UserRoleName } from '@/types';

interface AuthState {
  user: User | null;
  token: string | null;
  role: UserRoleName | null;
  isAuthenticated: boolean;
  expiresAt: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  role: null,
  isAuthenticated: false,
  expiresAt: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, action: PayloadAction<AuthSession>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.role = action.payload.user.role;
      state.expiresAt = action.payload.expiresAt;
      state.isAuthenticated = true;
    },
    updateCurrentUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.role = action.payload.role;
    },
    clearSession(state) {
      state.user = null;
      state.token = null;
      state.role = null;
      state.expiresAt = null;
      state.isAuthenticated = false;
    },
  },
});

export const { setSession, updateCurrentUser, clearSession } = authSlice.actions;
export default authSlice.reducer;
