// Serves the built site for all tests that do not need a host of their own.
import { SITE_URL } from './addresses.ts';
import { Host } from './host.ts';

await Host.start(Number(new URL(SITE_URL).port));
