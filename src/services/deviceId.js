const DEVICE_ID_STORAGE_KEY = 'kt_device_id';
let memoryFallbackId = null;

function generateDeviceId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Returns the persistent anonymous device identifier stored in localStorage.
 * Silently generates and stores a new UUID on first access.
 */
export function getDeviceId() {
  try {
    const existing = window.localStorage.getItem(DEVICE_ID_STORAGE_KEY);
    if (existing && existing.trim()) {
      return existing;
    }
    const created = generateDeviceId();
    window.localStorage.setItem(DEVICE_ID_STORAGE_KEY, created);
    return created;
  } catch {
    // Stable in-memory fallback when localStorage is unavailable
    if (!memoryFallbackId) {
      memoryFallbackId = generateDeviceId();
    }
    return memoryFallbackId;
  }
}
