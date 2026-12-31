// Browsers may block the storage (private browsing, settings): the application works without
// it, the choices of the user are just forgotten when the page is closed.

/**
 * @param {string} key
 * @returns {string | null}
 */
export function readSetting(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * @param {string} key
 * @param {string} value
 */
export function saveSetting(key, value) {
  try {
    localStorage.setItem(key, value);
  } catch {
    // Storage blocked.
  }
}
