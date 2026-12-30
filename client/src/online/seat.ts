// A browser proves its seat by sending the same key on every join and retry.
// Keep the original storage format so refreshing an existing room still works.

/** Where the browser keeps the key to a room. */
const storageName = (code: string) => `gomoku-room-${code.toUpperCase()}`;
/** The same keys for as long as the page is open, for browsers that keep nothing. */
const sessionKeys = new Map<string, string>();

/** The key this browser has for a room, or null. */
export function loadToken(code: string): string | null {
  const id = storageName(code);
  const current = sessionKeys.get(id);
  if (current) return current;
  try {
    return localStorage.getItem(id);
  } catch {
    return null;
  }
}

/** Keep the latest key even if a stale saved value cannot be overwritten. */
export function saveToken(code: string, token: string): boolean {
  const id = storageName(code);
  sessionKeys.set(id, token);
  try {
    localStorage.setItem(id, token);
    return localStorage.getItem(id) === token;
  } catch {
    return false;
  }
}

/** Remove the current key only. A late 404 must not discard a newer seat. */
export function forgetToken(code: string, token: string): boolean {
  const id = storageName(code);
  if (sessionKeys.get(id) === token) sessionKeys.delete(id);
  try {
    if (localStorage.getItem(id) !== token) return true;
    localStorage.removeItem(id);
    return localStorage.getItem(id) !== token;
  } catch {
    return false;
  }
}

/** The key has as many random bytes as one that the server makes (server/src/tokens.ts), written in hex. */
const KEY_BYTES = 16;
const HEX = 16;

/** Choose a key before joining, so a retry after a lost reply takes the same seat. */
export function seatKey(code: string): string {
  const known = loadToken(code);
  if (known) return known;
  const bytes = crypto.getRandomValues(new Uint8Array(KEY_BYTES));
  const fresh = Array.from(bytes, (byte) => byte.toString(HEX).padStart(2, '0')).join('');
  saveToken(code, fresh);
  return fresh;
}
