import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthSession, User, UserRoleName } from '@/modules/shared/types';

interface AuthState {
  user: User | null;
  token: string | null;
  role: UserRoleName | null;
  isAuthenticated: boolean;
  bootstrapping: boolean;
  authError: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  role: null,
  isAuthenticated: false,
  bootstrapping: true,
  authError: null,
};

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    setSession(state, action: PayloadAction<AuthSession>) {
      state.user = action.payload.user;
      state.token = action.payload.token;
      state.role = action.payload.user.role;
      state.isAuthenticated = true;
      state.bootstrapping = false;
      state.authError = null;
    },
    updateCurrentUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.role = action.payload.role;
    },
    clearSession(state) {
      state.user = null;
      state.token = null;
      state.role = null;
      state.isAuthenticated = false;
    },
    setBootstrapping(state, action: PayloadAction<boolean>) {
      state.bootstrapping = action.payload;
    },
    setAuthError(state, action: PayloadAction<string | null>) {
      state.authError = action.payload;
    },
  },
});

export const { setSession, updateCurrentUser, clearSession, setBootstrapping, setAuthError } =
  authSlice.actions;
export default authSlice.reducer;
