import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { queryClient } from '@/queries/queryClient';
import { AppRouter } from '@/routes/AppRouter';
import { registerApiAuthHandlers } from '@/services/apiClient';
import { store } from '@/store';
import { clearSession } from '@/store/slices/authSlice';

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
