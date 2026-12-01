import { useEffect } from 'react';
import { AppRouter } from './router';
import { useAuthStore } from '../store/authStore';
import { ToastContainer } from '../components/common/Toast';

export function App() {
  const initializeAuth = useAuthStore((s) => s.initializeAuth);

  useEffect(() => {
    initializeAuth();
  }, [initializeAuth]);

  return (
    <>
      <AppRouter />
      <ToastContainer />
    </>
  );
}

export default App;

