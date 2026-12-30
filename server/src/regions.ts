// Where the terms of the vision model do not allow its free tier.
import type { Request } from 'express';
import { countryOf } from './security.ts';
import type { VisionKind } from './visionModel.ts';

/**
 * Where the Gemini API terms allow only paid use when an app serves end users:
 * the European Union and the rest of the EEA (Iceland, Liechtenstein, Norway),
 * Switzerland and the United Kingdom. Country codes as ISO 3166-1 alpha-2.
 */
const PAID_ONLY_COUNTRIES: ReadonlySet<string> = new Set(
  'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH GB'.split(' '),
);
/** Codes that stand for no single country. */
const NO_COUNTRY = ['ZZ', 'EU', 'UN'];

const regions = new Intl.DisplayNames(['en'], { type: 'region', fallback: 'none' });

/** Is this the code of a single country? */
const isCountry = (code: string): boolean =>
  /^[A-Z]{2}$/.test(code) && !NO_COUNTRY.includes(code) && regions.of(code) !== undefined;

/** Only trust Vercel's country header on Vercel. Don't use the free tier there if location is unknown. */
export function paidOnlyRegion(req: Request, kind: VisionKind, env: NodeJS.ProcessEnv = process.env): boolean {
  if (!env.VERCEL || env.GEMINI_PAID === 'true' || kind !== 'gemini') return false;
  const country = countryOf(req);
  if (!isCountry(country)) return true;
  return PAID_ONLY_COUNTRIES.has(new Intl.Locale(`en-${country}`).region ?? country);
}
