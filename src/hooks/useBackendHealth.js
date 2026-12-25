import { useCallback, useEffect, useState } from 'react';
import { API_BASE_URL, checkHealth } from '../services/api';

/**
 * Checks GET /health on the configured backend API.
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
        setErrorMessage('Backend responded, but health status was not "ok".');
      }
    } catch (err) {
      setStatus('offline');
      setErrorMessage(err?.message || 'Backend health check failed.');
    } finally {
      setLastChecked(new Date().toISOString());
    }
  }, []);

  useEffect(() => {
    recheck();
  }, [recheck]);

  return { status, lastChecked, errorMessage, recheck, apiBaseUrl: API_BASE_URL };
}
