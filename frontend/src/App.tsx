import { useEffect } from 'react';
import { RouterProvider } from 'react-router-dom';
import { Provider } from 'react-redux';
import { Toaster } from 'react-hot-toast';
import { store } from './store';
import { fetchMe } from './store/authSlice';
import { ensureCsrfToken } from './services/api';
import { ThemeProvider } from './contexts/ThemeContext';
import { router } from './routes';
import PWAInstallPrompt from './components/PWAInstallPrompt';
import UpdateBanner from './components/UpdateBanner';
import OfflineIndicator from './components/OfflineIndicator';

function AuthBootstrap() {
  useEffect(() => {
    void Promise.all([store.dispatch(fetchMe()), ensureCsrfToken()]);
  }, []);
  return null;
}

export default function App() {
  return (
    <Provider store={store}>
      <AuthBootstrap />
      <ThemeProvider>
        <OfflineIndicator />
        <UpdateBanner />
        <RouterProvider router={router} future={{ v7_startTransition: true }} />
        <PWAInstallPrompt />
        <Toaster
          position="top-right"
          toastOptions={{
            duration: 4000,
            style: {
              background: 'hsl(var(--background))',
              color: 'hsl(var(--foreground))',
              border: '1px solid hsl(var(--border))',
            },
          }}
        />
      </ThemeProvider>
    </Provider>
  );
}
