/**
 * Formats a date to YYYY-MM-DD string.
 * @param {Date | string | number} date
 * @returns {string} Formatted date (YYYY-MM-DD)
 */
export function formatDate(date) {
  const d = date instanceof Date ? date : new Date(date);
  if (isNaN(d.getTime())) return '';
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Retrieves a token (e.g., JWT) from localStorage.
 * Tries multiple common keys to ensure cross-refresh consistency.
 * @returns {string|null}
 */
export function getToken() {
  try {
    // Try commonly used keys
    const keys = ['token', 'authToken'];
    for (const key of keys) {
      const val = localStorage.getItem(key);
      if (val) return val;
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Sets a token (e.g., JWT) to localStorage using both main and backup keys.
 * This helps survive reload glitches and preserves token availability.
 * @param {string} token
 */
export function setToken(token) {
  try {
    localStorage.setItem('token', token);
    localStorage.setItem('authToken', token);
  } catch {}
}

/**
 * Removes a token from localStorage (from all known keys).
 */
export function removeToken() {
  try {
    localStorage.removeItem('token');
    localStorage.removeItem('authToken');
  } catch {}
}

/**
 * Retrieves the user's role from localStorage, trying several options.
 * Ensures role persists reliably across reloads.
 * @returns {string|null}
 */
export function getUserRole() {
  try {
    // 1. Direct key, if stored
    const directRole = localStorage.getItem('role');
    if (directRole) return directRole;

    // 2. User object as JSON
    const userStr = localStorage.getItem('user');
    if (userStr) {
      try {
        // Defensive parse
        const user = JSON.parse(userStr);
        if (user && typeof user.role === 'string') return user.role;
      } catch {}
    }

    // 3. Decode token if available
    const token = getToken();
    const payload = token ? getUserFromToken(token) : null;
    if (payload && typeof payload.role === 'string') return payload.role;

    return null;
  } catch {
    return null;
  }
}

/**
 * Decodes user information (payload) from a JWT safely.
 * Falls back to null if token invalid or malformed.
 * @param {string} [token]
 * @returns {object|null}
 */
export function getUserFromToken(token) {
  try {
    const _token = token || getToken();
    if (!_token) return null;
    // JWT: header.payload.signature
    const parts = _token.split('.');
    if (parts.length !== 3) return null;
    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    // Decode base64url
    const jsonPayload = decodeURIComponent(
      atob(base64)
        .split('')
        .map(c => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );
    return JSON.parse(jsonPayload);
  } catch {
    return null;
  }
}

/**
 * Determines if the user is authenticated by reliably checking both token and user info.
 * Prevents false-unauthenticated state after a page reload.
 * @returns {boolean}
 */
export function isAuthenticated() {
  // Try to get a valid token (checks multiple keys)
  const token = getToken();
  if (token) return true;

  // Fallback: check if user info is persisted
  try {
    const userStr = localStorage.getItem('user');
    if (userStr) {
      const user = JSON.parse(userStr);
      if (user && user.role && user.id) return true;
    }
  } catch {}
  return false;
}

/**
 * Handles API errors and extracts a user-friendly error message.
 * @param {any} error
 * @returns {string} Error message
 */
export function handleApiError(error) {
  if (!error) return 'Unknown error occurred';
  if (typeof error === 'string') return error;
  if (error.response && error.response.data && typeof error.response.data === 'string')
    return error.response.data;
  if (error.response && error.response.data && error.response.data.message)
    return error.response.data.message;
  if (error.message) return error.message;
  return 'An unexpected error occurred';
}
