// A browser proves its seat by sending the same key on every join and retry.
// Keep the original storage format so refreshing an existing room still works.
const key = (code: string) => `gomoku-room-${code.toUpperCase()}`;
const sessionKeys = new Map<string, string>();

export function loadToken(code: string): string | null {
  const id = key(code);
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
  const id = key(code);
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
  const id = key(code);
  if (sessionKeys.get(id) === token) sessionKeys.delete(id);
  try {
    if (localStorage.getItem(id) !== token) return true;
    localStorage.removeItem(id);
    return localStorage.getItem(id) !== token;
  } catch {
    return false;
  }
}

/** Choose a key before joining, so a retry after a lost reply takes the same seat. */
export function seatKey(code: string): string {
  const known = loadToken(code);
  if (known) return known;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const fresh = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
  saveToken(code, fresh);
  return fresh;
}
