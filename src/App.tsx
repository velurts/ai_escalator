import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/modules/shared/components/common/ErrorBoundary';
import { HealthBanner } from '@/modules/shared/components/common/HealthBanner';
import { LoadingSkeleton } from '@/modules/shared/components/common/LoadingSkeleton';
import { queryClient } from '@/modules/shared/queries/queryClient';
import { authService } from '@/modules/shared/services/authService';
import { registerApiAuthHandlers } from '@/modules/shared/services/apiClient';
import { normalizeApiError } from '@/modules/shared/utils/errorHandler';
import { AppRouter } from '@/routes/AppRouter';
import { useAppSelector } from '@/redux/hooks';
import { store } from '@/redux/store';
import {
  clearSession,
  setAuthError,
  setBootstrapping,
  setSession,
} from '@/redux/slices/authSlice';

let initialSessionPromise: Promise<Awaited<ReturnType<typeof authService.getCurrentUser>>> | null =
  null;

function AppBootstrapper() {
  const bootstrapping = useAppSelector((s) => s.auth.bootstrapping);

  useEffect(() => {
    registerApiAuthHandlers(
      () => store.getState().auth.token,
      () => {
        queryClient.clear();
        store.dispatch(clearSession());
      }
    );

    let active = true;
    const bootstrapSession = async () => {
      try {
        if (!initialSessionPromise) {
          initialSessionPromise = authService.getCurrentUser();
        }
        const user = await initialSessionPromise;
        if (!active) return;
        store.dispatch(setSession({ user, token: 'cookie-session' }));
      } catch (err) {
        if (!active) return;
        const normalized = normalizeApiError(err);
        store.dispatch(clearSession());
        if (normalized.status === 403 && normalized.message) {
          store.dispatch(setAuthError(normalized.message));
        }
      } finally {
        initialSessionPromise = null;
        if (active) {
          store.dispatch(setBootstrapping(false));
        }
      }
    };

    void bootstrapSession();
    return () => {
      active = false;
    };
  }, []);

  if (bootstrapping) {
    return (
      <div className="min-h-screen bg-[#F8FAFC]">
        <HealthBanner />
        <div className="mx-auto max-w-4xl p-8">
          <LoadingSkeleton rows={6} />
        </div>
      </div>
    );
  }

  return (
    <>
      <HealthBanner />
      <AppRouter />
    </>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <Provider store={store}>
        <QueryClientProvider client={queryClient}>
          <BrowserRouter>
            <AppBootstrapper />
            <Toaster position="top-right" richColors closeButton />
          </BrowserRouter>
        </QueryClientProvider>
      </Provider>
    </ErrorBoundary>
  );
}

export default App;
