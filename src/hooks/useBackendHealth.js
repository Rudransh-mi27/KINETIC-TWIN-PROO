import { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL, IS_DEV, checkHealth } from '../services/api';

/**
 * Checks service health.
 * Status values: 'checking' | 'online' | 'offline'
 */
export function useBackendHealth() {
  const [status, setStatus] = useState('checking');
  const [lastChecked, setLastChecked] = useState(null);
  const [errorMessage, setErrorMessage] = useState(null);

  const recheck = useCallback(async () => {
    setStatus('checking');
    setErrorMessage(null);
    try {
      const data = await checkHealth();
      if (data?.status === 'ok') {
        setStatus('online');
      } else {
        setStatus('offline');
        setErrorMessage(
          IS_DEV
            ? 'Backend responded, but health status was not "ok".'
            : 'Service is currently unavailable. Please try again shortly.'
        );
      }
    } catch (err) {
      setStatus('offline');
      setErrorMessage(
        err?.message ||
          (IS_DEV
            ? 'Backend health check failed.'
            : 'Service is currently unavailable. Please try again shortly.')
      );
    } finally {
      setLastChecked(new Date().toISOString());
    }
  }, []);

  useEffect(() => {
    recheck();
  }, [recheck]);

  return { status, lastChecked, errorMessage, recheck, apiBaseUrl: IS_DEV ? API_BASE_URL : null };
}
