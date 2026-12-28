// Seat tokens: whoever holds one plays in that seat. They are stored as SHA-256 hashes, so a copy of the
// database does not hand out anyone's seat, and they are compared in constant time.
import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const TOKEN_BYTES = 16;
/** Length of a stored SHA-256 hash in hex. */
const HASH_LENGTH = 64;
const TOKEN = new RegExp(`^[0-9a-f]{${TOKEN_BYTES * 2}}$`);

/** A random seat token made by the server: 32 hex characters (128 random bits). */
export const newToken = (): string => randomBytes(TOKEN_BYTES).toString('hex');

/** True for a key a browser chose itself, if it has the same shape as a server-made token. */
export const isClientKey = (key: string | undefined): key is string => key !== undefined && TOKEN.test(key);

/** What is stored for a seat token: its SHA-256 hash, in hex. */
export const hashToken = (token: string): string => createHash('sha256').update(token).digest('hex');

/** Constant-time string comparison (false at once only if the lengths differ, which says nothing secret). */
export function sameSecret(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Does `token` open the seat whose stored value is `stored`? Stored values are
 * hashes; rooms created before hashing was added still hold the token itself
 * (half as long) until they expire, so both match.
 */
export function tokenMatches(stored: string, token: string | undefined): boolean {
  if (!stored || !token) return false;
  return sameSecret(stored, stored.length === HASH_LENGTH ? hashToken(token) : token);
}
