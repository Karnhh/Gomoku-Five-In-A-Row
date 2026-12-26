// Runs the API for the tests on a free port and calls it like a client.
import { after, before } from 'node:test';
import type { Server } from 'node:http';
import { once } from 'node:events';
import type { Express } from 'express';

// Bind to loopback only. once() rejects with the actual socket error if listening fails.
export async function startTestApi(app: Express) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP address');
  return { server, origin: `http://127.0.0.1:${address.port}` };
}

/** Starts the app before the tests of a file and stops it after them. `path` comes before that of every call. */
export function testApi(app: () => Express, path = '/api') {
  let server: Server;
  let origin: string;
  before(async () => {
    ({ server, origin } = await startTestApi(app()));
  });
  after(() => server?.close());

  const url = (to: string) => origin + path + to;
  async function call(method: string, to: string, token?: string, body?: unknown) {
    const res = await fetch(url(to), {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each test knows the reply it expects
    const json = (await res.json().catch(() => null)) as any;
    return { status: res.status, headers: res.headers, body: json };
  }
  return { url, call };
}
