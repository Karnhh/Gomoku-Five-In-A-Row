// Runs the API for the tests on a free port and calls it like a client.
import { after, before } from 'node:test';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Express } from 'express';

/** Starts the app before the tests of a file and stops it after them. `path` comes before that of every call. */
export function testApi(app: () => Express, path = '/api') {
  let server: Server;
  before(
    () =>
      new Promise<void>((ready) => {
        server = app().listen(0, () => ready());
      }),
  );
  after(() => server.close());

  const url = (to: string) => `http://localhost:${(server.address() as AddressInfo).port}${path}${to}`;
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
