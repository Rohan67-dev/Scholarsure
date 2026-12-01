import { useCallback } from 'react';
import { useToastStore } from '../store/toastStore';

export function useToast() {
  const addToast = useToastStore((s) => s.addToast);

  const toast = useCallback(
    (message, options = {}) => addToast({ message, ...options }),
    [addToast]
  );

  const success = useCallback(
    (message, title = 'Success') => addToast({ message, title, type: 'success' }),
    [addToast]
  );

  const error = useCallback(
    (message, title = 'Something went wrong') => addToast({ message, title, type: 'error' }),
    [addToast]
  );

  const warning = useCallback(
    (message, title = 'Notice') => addToast({ message, title, type: 'warning' }),
    [addToast]
  );

  const info = useCallback(
    (message, title = 'Update') => addToast({ message, title, type: 'info' }),
    [addToast]
  );

  return { toast, success, error, warning, info };
}

