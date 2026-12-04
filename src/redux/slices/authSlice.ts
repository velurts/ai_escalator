import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthSession, User, UserRoleName } from '@/modules/shared/types';

const SESSION_STORAGE_KEY = 'vg_auth_session';

interface AuthState {
  user: User | null;
  token: string | null;
  role: UserRoleName | null;
  isAuthenticated: boolean;
  expiresAt: string | null;
}

const emptyState: AuthState = {
  user: null,
  token: null,
  role: null,
  isAuthenticated: false,
  expiresAt: null,
};

function loadPersistedSession(): AuthState {
  if (typeof window === 'undefined') return emptyState;
  try {
    const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return emptyState;
    const parsed = JSON.parse(raw) as AuthSession;
    if (!parsed?.user || !parsed?.token) return emptyState;
    if (parsed.expiresAt && new Date(parsed.expiresAt).getTime() <= Date.now()) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
      return emptyState;
    }
    return {
      user: parsed.user,
      token: parsed.token,
      role: parsed.user.role,
      expiresAt: parsed.expiresAt,
      isAuthenticated: true,
    };
  } catch {
    return emptyState;
  }
}

function savePersistedSession(session: AuthSession | null): void {
  if (typeof window === 'undefined') return;
  try {
    if (!session) {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    } else {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

const initialState: AuthState = loadPersistedSession();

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
      savePersistedSession(action.payload);
    },
    updateCurrentUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.role = action.payload.role;
      if (state.token && state.expiresAt) {
        savePersistedSession({
          user: action.payload,
          token: state.token,
          expiresAt: state.expiresAt,
        });
      }
    },
    clearSession(state) {
      state.user = null;
      state.token = null;
      state.role = null;
      state.expiresAt = null;
      state.isAuthenticated = false;
      savePersistedSession(null);
    },
  },
});

export const { setSession, updateCurrentUser, clearSession } = authSlice.actions;
export default authSlice.reducer;
