import { useCallback, useEffect, useState } from 'react';
import { getSessions } from '../services/api';

/**
 * Fetches workout history from GET /api/sessions.
 * Never returns fabricated sessions on error or empty database.
 */
export function useSessions() {
  const [sessions, setSessions] = useState([]);
  const [count, setCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await getSessions();
      setSessions(result.data);
      setCount(result.count);
    } catch (err) {
      setSessions([]);
      setCount(0);
      setError(
        err?.message ||
          (import.meta.env.DEV
            ? 'Unable to load workout sessions from the backend.'
            : 'Unable to load your workouts right now. Please try again later.')
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  return { sessions, count, loading, error, refresh };
}
