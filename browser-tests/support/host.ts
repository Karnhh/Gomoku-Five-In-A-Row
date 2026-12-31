// A small web host that answers like Vercel: an address it does not know gets the site's page, and so
// does a file that is no longer there. A test can take files away or put a newer version online.
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import type { IncomingMessage, ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SITE = fileURLToPath(new URL('../dist/site', import.meta.url));

/** What Vercel sends with every file. */
const { headers, redirects } = JSON.parse(
  readFileSync(new URL('../../client/vercel.json', import.meta.url), 'utf8'),
) as {
  headers: { headers: { key: string; value: string }[] }[];
  redirects: { source: string; missing: { key: string; value: string }[]; destination: string }[];
};
const HEADERS = {
  ...Object.fromEntries(headers[0].headers.map(({ key, value }) => [key, value])),
  'Cache-Control': 'public, max-age=0, must-revalidate',
};

/** What the files are, by the ends of their names. */
const TYPES: Record<string, string> = {
  '.css': 'text/css; charset=utf-8',
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

/** The connection breaks, no answer comes, or something else has the place of the file. */
type Reason = 'network' | 'silence' | 'replaced';

/** The site as one host serves it. */
export class Host {
  /** How many times the site was opened or reloaded. */
  opened = 0;
  /** Nobody gets an answer. */
  offline = false;
  /** Every answer takes this long, in ms, or only the answers for some files. */
  delay = 0;
  delayed = /./;
  /** Where the site is. */
  url = '';
  private lost: RegExp | null = null;
  private because: Reason = 'network';
  private newer = false;
  private opensOnReload = false;
  private readonly server = createServer((request, response) => {
    if (this.delay && this.delayed.test(request.url ?? '')) {
      setTimeout(() => this.answer(request, response), this.delay);
    } else {
      this.answer(request, response);
    }
  });

  /** Start on this port, or on any free one. */
  static async start(port = 0): Promise<Host> {
    const host = new Host();
    // Node hangs up after 5 silent seconds, just as long as some tests look at a page before the next one.
    // WebKit on Linux may ask for a file in that very moment, and the file is lost.
    host.server.keepAliveTimeout = 10 * 60_000;
    await new Promise<void>((ready) => {
      host.server.listen(port, 'localhost', ready);
    });
    host.url = `http://localhost:${(host.server.address() as AddressInfo).port}`;
    return host;
  }

  /** Nobody gets an answer any more, and the port is free again. */
  close(): void {
    this.server.closeAllConnections();
    this.server.close();
  }

  /** From now on these files do not arrive. */
  lose(files: RegExp, because: Reason): void {
    this.lost = files;
    this.because = because;
  }

  /** These files do not arrive until somebody opens the site once more. */
  loseUntilReload(files: RegExp): void {
    this.lose(files, 'network');
    this.opensOnReload = true;
  }

  /** Everything arrives again. */
  restore(): void {
    this.lost = null;
    this.newer = false;
    this.opensOnReload = false;
  }

  /**
   * A newer version goes online, so the files of the old one are gone. Reloading opens it (for a test it
   * is the same build again), unless `lost` names files that are missing from then on.
   */
  deploy(lost?: RegExp): void {
    this.lose(lost ?? /./, 'replaced');
    this.newer = true;
    this.opensOnReload = !lost;
  }

  /** Answers one request. */
  private answer(request: IncomingMessage, response: ServerResponse): void {
    if (this.offline) {
      request.socket.destroy();
      return;
    }
    const path = new URL(request.url ?? '/', 'http://localhost').pathname; // without any ".."
    const elsewhere = redirectOf(path, request);
    if (elsewhere) {
      response.writeHead(307, { Location: elsewhere }).end();
      return;
    }
    const isOpening = request.headers.accept?.includes('text/html') === true;
    if (isOpening) this.open();
    const isLost = path.startsWith('/assets/') && this.lost?.test(path) === true;
    if (isLost && this.because === 'silence') return;
    if (isLost && this.because === 'network') request.socket.destroy();
    else if (isLost || !sendFile(path, response)) this.sendPage(response, isOpening);
  }

  /** Counts a visit, which also gets the newer version if there is one. */
  private open(): void {
    this.opened += 1;
    if (this.opened > 1 && this.opensOnReload) this.restore();
  }

  /** The page of a newer version has another main script, which is how an old tab notices. */
  private sendPage(response: ServerResponse, isOpening: boolean): void {
    const page = readFileSync(join(SITE, 'index.html'), 'utf8');
    response.writeHead(200, { ...HEADERS, 'Content-Type': TYPES['.html'] });
    response.end(this.newer && !isOpening ? page.replace(/index-[\w-]+\.js/, 'index-newer.js') : page);
  }
}

/** Where Vercel sends a visitor from another country. It adds the country to every request. */
function redirectOf(path: string, { headers: sent }: IncomingMessage): string | undefined {
  const known: IncomingMessage['headers'] = { 'x-vercel-ip-country': 'TH', ...sent }; // a test that names none is in Thailand
  return redirects.find(({ source, missing }) => {
    const isMissing = missing.every(({ key, value }) => known[key] !== value);
    return isMissing && new RegExp(`^${source.replace(':path', '')}$`).test(path);
  })?.destination;
}

/** False if the site has no such file. */
function sendFile(path: string, response: ServerResponse): boolean {
  const file = join(SITE, path);
  if (path === '/' || !existsSync(file) || !statSync(file).isFile()) return false;
  response.writeHead(200, { ...HEADERS, 'Content-Type': TYPES[extname(file)] ?? 'application/octet-stream' });
  createReadStream(file).pipe(response);
  return true;
}
