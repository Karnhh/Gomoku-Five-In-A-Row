// Runs the API for the tests on a free port and calls it like a client.
import { after, before } from 'node:test';
import type { Server } from 'node:http';
import { once } from 'node:events';
import type { Express } from 'express';
import type { EventType } from './log.ts';
import type { MemoryStore } from './memoryStore.ts';

// Bind to loopback only. once() rejects with the actual socket error if listening fails.
export async function startTestApi(app: Express) {
  const server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  if (!address || typeof address === 'string') throw new Error('Expected a TCP address');
  return { server, origin: `http://127.0.0.1:${address.port}` };
}

/** What the log of a store says about a room: everything, or one kind of event. */
export const loggedIn = (store: MemoryStore) => (code: string, type?: EventType) =>
  store.events.filter((event) => event.code === code && (!type || event.type === type));

const JSON_BODY = { 'Content-Type': 'application/json' };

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
      headers: { ...JSON_BODY, ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each test knows the reply it expects
    const json = (await res.json().catch(() => null)) as any;
    return { status: res.status, headers: res.headers, body: json };
  }
  /** Sends a body as it is, which need not be JSON. */
  const send = (to: string, body: string, headers: Record<string, string> = {}) =>
    fetch(url(to), { method: 'POST', headers: { ...JSON_BODY, ...headers }, body });
  return { url, call, send };
}
