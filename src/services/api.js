/**
 * Centralized API service for KineticTwin Pro.
 *
 * Configure the backend base URL in a single place via `.env`:
 *   VITE_API_BASE_URL=http://localhost:5050/api
 *
 * Production example (placeholder — replace with deployed Render URL):
 *   VITE_API_BASE_URL=https://<your-render-app>.onrender.com/api
 *
 * Endpoints strictly follow the supplied backend contract:
 *   GET  /health
 *   POST /sessions
 *   GET  /sessions
 *   GET  /sessions/:id/report
 */
export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5050/api'
).replace(/\/+$/, '');

/**
 * Allowed enum values confirmed by the backend contract.
 * NOTE: Initial frontend prompt mentioned "lunges", whereas the backend
 * currently supports "squat", "pushup", and "deadlift".
 * Do NOT silently submit unsupported exercise values.
 */
export const SUPPORTED_BACKEND_EXERCISES = ['squat', 'pushup', 'deadlift'];
export const ALLOWED_REP_STATUSES = ['safe', 'warning', 'danger'];
export const ALLOWED_RISK_LEVELS = ['low', 'moderate', 'high'];
export const ALLOWED_ALERT_TYPES = ['back_tilt', 'knee_valgus', 'fatigue_drop'];

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', details = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/**
 * Internal fetch wrapper with consistent timeout and error normalization.
 */
async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`;
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 10000;
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...options,
      signal: controller.signal,
      headers: {
         ...(options.body ? { 'Content-Type': 'application/json' } :
          {}),
        ...(options.headers || {}),
      },
    });

    let payload = null;
    const contentType = response.headers.get('content-type') || '';
    if (contentType.includes('application/json')) {
      payload = await response.json().catch(() => null);
    } else {
      const text = await response.text().catch(() => '');
      payload = text ? { raw: text } : null;
    }

    if (!response.ok) {
      const serverMessage =
        payload?.error || payload?.message || `Request failed with status ${response.status}`;

      if (response.status === 400) {
        throw new ApiError(serverMessage, { status: 400, code: 'BAD_REQUEST', details: payload });
      }
      if (response.status === 404) {
        throw new ApiError(serverMessage, { status: 404, code: 'NOT_FOUND', details: payload });
      }
      if (response.status >= 500) {
        throw new ApiError(serverMessage, { status: response.status, code: 'SERVER_ERROR', details: payload });
      }
      throw new ApiError(serverMessage, { status: response.status, code: 'HTTP_ERROR', details: payload });
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (err?.name === 'AbortError') {
      throw new ApiError(
        `Request timed out contacting the backend at ${API_BASE_URL}. Please ensure the server is running.`,
        { status: 0, code: 'TIMEOUT' }
      );
    }
    throw new ApiError(
      `Unable to reach the KineticTwin backend at ${API_BASE_URL}. Verify the server is running and CORS is enabled.`,
      { status: 0, code: 'NETWORK_ERROR', details: err }
    );
  } finally {
    window.clearTimeout(timeoutId);
  }
}

/**
 * Endpoint 1: Health Check
 * GET /health -> { status: "ok" }
 */
export async function checkHealth() {
  return request('/health', { method: 'GET', timeoutMs: 5000 });
}

/**
 * Endpoint 2: Save Workout Session
 * POST /sessions
 */
export async function saveSession(sessionPayload) {
  if (!sessionPayload || typeof sessionPayload !== 'object') {
    throw new ApiError('Session payload is required.', { status: 400, code: 'VALIDATION_ERROR' });
  }

  if (!SUPPORTED_BACKEND_EXERCISES.includes(sessionPayload.exercise)) {
    throw new ApiError(
      `Exercise "${sessionPayload.exercise}" is not yet supported by the backend API. Confirmed values: ${SUPPORTED_BACKEND_EXERCISES.join(', ')}.`,
      { status: 400, code: 'UNSUPPORTED_EXERCISE' }
    );
  }

  if (!Array.isArray(sessionPayload.reps) || sessionPayload.reps.length === 0) {
    throw new ApiError('At least one recorded repetition is required before saving.', {
      status: 400,
      code: 'NO_REPS',
    });
  }

  return request('/sessions', {
    method: 'POST',
    body: JSON.stringify(sessionPayload),
  });
}

/**
 * Endpoint 3: Get Workout History
 * GET /sessions -> { success: true, count, data: [...] }
 */
export async function getSessions() {
  const response = await request('/sessions', { method: 'GET' });
  return {
    success: Boolean(response?.success ?? true),
    count: typeof response?.count === 'number' ? response.count : Array.isArray(response?.data) ? response.data.length : 0,
    data: Array.isArray(response?.data) ? response.data : [],
  };
}

/**
 * Endpoint 4: Get Detailed Workout Report
 * GET /sessions/:id/report
 */
export async function getSessionReport(sessionId) {
  if (!sessionId) {
    throw new ApiError('A session ID is required to load a workout report.', {
      status: 400,
      code: 'MISSING_ID',
    });
  }
  const response = await request(`/sessions/${encodeURIComponent(sessionId)}/report`, {
    method: 'GET',
  });
  // Support both wrapped `{ success, data: {...} }` and direct report object shapes
  if (response && typeof response === 'object' && response.data && typeof response.data === 'object') {
    return response.data;
  }
  return response;
}
