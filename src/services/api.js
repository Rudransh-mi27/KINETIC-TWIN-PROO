import { getDeviceId } from './deviceId';

/**
 * Centralized API service for KinetiQ Pro.
 *
 * Configure the backend base URL in a single place via `.env`:
 *   VITE_API_BASE_URL=http://localhost:5050/api
 *
 * Production Render backend URL:
 *   VITE_API_BASE_URL=https://kinetictwin-pro-1.onrender.com/api
 *
 * Endpoints strictly follow the supplied backend contract:
 *   GET  /health
 *   POST /sessions
 *   GET  /sessions
 *   GET  /sessions/:id/report
 *   POST /chat
 */
export const IS_DEV = Boolean(import.meta.env.DEV);

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'https://kinetictwin-pro-1.onrender.com/api'
).replace(/\/+$/, '');

/**
 * Allowed enum values confirmed by the backend contract.
 * Do NOT silently submit unsupported exercise values.
 */
export const SUPPORTED_BACKEND_EXERCISES = ['squat', 'pushup', 'deadlift', 'bicepCurl'];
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

      if (IS_DEV) {
        console.error(`[API ${response.status}] ${options.method || 'GET'} ${path}:`, payload);
      }

      if (response.status === 400) {
        throw new ApiError(
          IS_DEV ? serverMessage : 'Invalid request. Please check your input and try again.',
          { status: 400, code: 'BAD_REQUEST', details: IS_DEV ? payload : null }
        );
      }
      if (response.status === 404) {
        throw new ApiError(
          IS_DEV ? serverMessage : 'The requested item could not be found.',
          { status: 404, code: 'NOT_FOUND', details: IS_DEV ? payload : null }
        );
      }
      if (response.status === 429) {
        throw new ApiError(
          'Too many messages, please wait a minute and try again.',
          { status: 429, code: 'RATE_LIMITED', details: IS_DEV ? payload : null }
        );
      }
      if (response.status >= 500) {
        throw new ApiError(
          IS_DEV ? serverMessage : 'Something went wrong on our end. Please try again later.',
          { status: response.status, code: 'SERVER_ERROR', details: IS_DEV ? payload : null }
        );
      }
      throw new ApiError(
        IS_DEV ? serverMessage : 'Unable to complete your request. Please try again.',
        { status: response.status, code: 'HTTP_ERROR', details: IS_DEV ? payload : null }
      );
    }

    return payload;
  } catch (err) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (IS_DEV) {
      console.error(`[API NETWORK] ${options.method || 'GET'} ${url}:`, err);
    }
    if (err?.name === 'AbortError') {
      throw new ApiError(
        IS_DEV
          ? `Request timed out contacting the backend at ${API_BASE_URL}. Please ensure the server is running.`
          : 'The request took too long. Please check your connection and try again.',
        { status: 0, code: 'TIMEOUT' }
      );
    }
    throw new ApiError(
      IS_DEV
        ? `Unable to reach the KinetiQ Pro backend at ${API_BASE_URL}. Verify the server is running and CORS is enabled.`
        : 'Unable to connect right now. Please try again in a moment.',
      { status: 0, code: 'NETWORK_ERROR', details: IS_DEV ? err : null }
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
      IS_DEV
        ? `Exercise "${sessionPayload.exercise}" is not yet supported by the backend API. Confirmed values: ${SUPPORTED_BACKEND_EXERCISES.join(', ')}.`
        : 'This exercise is not available right now.',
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
    body: JSON.stringify({
      ...sessionPayload,
      deviceId: getDeviceId(),
    }),
  });
}

/**
 * Endpoint 3: Get Workout History
 * GET /sessions?deviceId=<id> -> { success: true, count, data: [...] }
 */
export async function getSessions() {
  const deviceId = getDeviceId();
  if (!deviceId) {
    return { success: true, count: 0, data: [] };
  }
  const response = await request(
    `/sessions?deviceId=${encodeURIComponent(deviceId)}`,
    { method: 'GET' }
  );
  return {
    success: Boolean(response?.success ?? true),
    count: typeof response?.count === 'number' ? response.count : Array.isArray(response?.data) ? response.data.length : 0,
    data: Array.isArray(response?.data) ? response.data : [],
  };
}

/**
 * Endpoint 4: Get Detailed Workout Report
 * GET /sessions/:id/report?deviceId=<id>
 */
export async function getSessionReport(sessionId) {
  if (!sessionId) {
    throw new ApiError('A session ID is required to load a workout report.', {
      status: 400,
      code: 'MISSING_ID',
    });
  }
  const deviceId = getDeviceId();
  const response = await request(
    `/sessions/${encodeURIComponent(sessionId)}/report?deviceId=${encodeURIComponent(deviceId)}`,
    {
      method: 'GET',
    }
  );
  // Support both wrapped `{ success, data: {...} }` and direct report object shapes
  if (response && typeof response === 'object' && response.data && typeof response.data === 'object') {
    return response.data;
  }
  return response;
}

/**
 * Endpoint 5: Kinetic AI Coach Chat
 * POST /chat -> { success: true, reply: "..." }
 */
export async function sendChatMessage({ message, history = [] }) {
  const trimmed = typeof message === 'string' ? message.trim() : '';
  if (!trimmed) {
    throw new ApiError('Please enter a message before sending.', {
      status: 400,
      code: 'VALIDATION_ERROR',
    });
  }
  if (trimmed.length > 1000) {
    throw new ApiError('Message must be 1000 characters or fewer.', {
      status: 400,
      code: 'VALIDATION_ERROR',
    });
  }

  const sanitizedHistory = Array.isArray(history)
    ? history
        .filter(
          (item) =>
            item &&
            (item.role === 'user' || item.role === 'assistant') &&
            typeof item.content === 'string' &&
            item.content.trim().length > 0
        )
        .slice(-10)
        .map(({ role, content }) => ({ role, content }))
    : [];

  try {
    const response = await request('/chat', {
      method: 'POST',
      timeoutMs: 25000,
      body: JSON.stringify({
        message: trimmed,
        history: sanitizedHistory,
        deviceId: getDeviceId(),
      }),
    });

    const reply = response?.reply || response?.data?.reply || response?.message;
    if (typeof reply !== 'string' || !reply.trim()) {
      throw new ApiError('AI Coach is temporarily unavailable. Please try again shortly.', {
        status: 502,
        code: 'INVALID_RESPONSE',
      });
    }

    return {
      success: Boolean(response?.success ?? true),
      reply: reply.trim(),
    };
  } catch (err) {
    if (err instanceof ApiError) {
      if (err.status === 429) {
        throw new ApiError('Too many messages, please wait a minute and try again.', {
          status: 429,
          code: 'RATE_LIMITED',
        });
      }
      if (err.status === 400) {
        throw new ApiError(
          IS_DEV
            ? err.message
            : 'Please enter a valid message (up to 1000 characters) and try again.',
          { status: 400, code: 'BAD_REQUEST' }
        );
      }
      if (err.status === 500 || err.status === 502 || err.status === 503 || err.status === 0) {
        throw new ApiError('AI Coach is temporarily unavailable. Please try again shortly.', {
          status: err.status,
          code: err.code,
        });
      }
    }
    throw new ApiError('AI Coach is temporarily unavailable. Please try again shortly.', {
      status: 0,
      code: 'CHAT_ERROR',
    });
  }
}
