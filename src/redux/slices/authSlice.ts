import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { AuthSession, User, UserRoleName } from '@/modules/shared/types';

const SELECTED_ORG_STORAGE_KEY = 'admin_selected_org_id';

function readStoredOrgId(): string | null {
  try {
    return window.sessionStorage.getItem(SELECTED_ORG_STORAGE_KEY);
  } catch {
    return null;
  }
}

function writeStoredOrgId(orgId: string | null) {
  try {
    if (orgId) {
      window.sessionStorage.setItem(SELECTED_ORG_STORAGE_KEY, orgId);
    } else {
      window.sessionStorage.removeItem(SELECTED_ORG_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors (private browsing / restricted contexts)
  }
}

function resolveAdminOrgId(user: User): string | null {
  if (user.role !== 'Admin') {
    writeStoredOrgId(null);
    return null;
  }
  const orgs = user.orgs ?? [];
  if (orgs.length === 1) {
    const onlyId = orgs[0].id;
    writeStoredOrgId(onlyId);
    return onlyId;
  }
  if (orgs.length > 1) {
    const stored = readStoredOrgId();
    if (stored && orgs.some((o) => o.id === stored)) {
      return stored;
    }
    writeStoredOrgId(null);
    return null;
  }
  writeStoredOrgId(null);
  return null;
}

interface AuthState {
  user: User | null;
  token: string | null;
  role: UserRoleName | null;
  selectedOrgId: string | null;
  isAuthenticated: boolean;
  bootstrapping: boolean;
  authError: string | null;
}

const initialState: AuthState = {
  user: null,
  token: null,
  role: null,
  selectedOrgId: readStoredOrgId(),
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
      state.selectedOrgId = resolveAdminOrgId(action.payload.user);
      state.isAuthenticated = true;
      state.bootstrapping = false;
      state.authError = null;
    },
    updateCurrentUser(state, action: PayloadAction<User>) {
      state.user = action.payload;
      state.role = action.payload.role;
      state.selectedOrgId = resolveAdminOrgId(action.payload);
    },
    setSelectedOrgId(state, action: PayloadAction<string | null>) {
      const next = action.payload;
      if (state.user?.role === 'Admin' && next) {
        const valid = (state.user.orgs ?? []).some((o) => o.id === next);
        state.selectedOrgId = valid ? next : null;
      } else {
        state.selectedOrgId = null;
      }
      writeStoredOrgId(state.selectedOrgId);
    },
    clearSession(state) {
      state.user = null;
      state.token = null;
      state.role = null;
      state.selectedOrgId = null;
      state.isAuthenticated = false;
      writeStoredOrgId(null);
    },
    setBootstrapping(state, action: PayloadAction<boolean>) {
      state.bootstrapping = action.payload;
    },
    setAuthError(state, action: PayloadAction<string | null>) {
      state.authError = action.payload;
    },
  },
});

export const {
  setSession,
  updateCurrentUser,
  setSelectedOrgId,
  clearSession,
  setBootstrapping,
  setAuthError,
} = authSlice.actions;
export default authSlice.reducer;
