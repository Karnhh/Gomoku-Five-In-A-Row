// Which addresses the API may have.
const LOCAL_HOSTS = ['localhost', '127.0.0.1', '[::1]'];

/** Refuses an address of the API that a visitor's browser must not send anything to. */
export function assertSafeApi(address: string): void {
  const { protocol, hostname, username, password, search, hash } = new URL(address);
  const isLocal = protocol === 'http:' && LOCAL_HOSTS.includes(hostname) && !process.env.VERCEL;
  const isPlain = !(username || password || search || hash);
  if (!isPlain || !(protocol === 'https:' || isLocal)) {
    throw new Error('Use an HTTPS API URL without credentials, query or fragment');
  }
}
