import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/modules/shared/components/common/ErrorBoundary';
import { queryClient } from '@/modules/shared/queries/queryClient';
import { AppRouter } from '@/routes/AppRouter';
import { registerApiAuthHandlers } from '@/modules/shared/services/apiClient';
import { store } from '@/redux/store';
import { clearSession } from '@/redux/slices/authSlice';

function AppBootstrapper() {
  useEffect(() => {
    registerApiAuthHandlers(
      () => store.getState().auth.token,
      () => store.dispatch(clearSession())
    );
  }, []);

  return <AppRouter />;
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
