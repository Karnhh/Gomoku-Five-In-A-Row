// Turns a message from locales/ into text: fills in its values and makes its choices by the rules of the language.
// messageParser.ts has the syntax.
import { lastOf } from '@gomoku/shared/lists';
import { englishBrailleNumber, thaiBrailleNumber } from './braille/numbers.ts';
import { akkadianNumber, sumerianNumber } from './cuneiform/numbers.ts';
import { egyptianNumber } from './egyptian/numbers.ts';
import { numberLocales, pluralLocales } from './languages.ts';
import { mayaNumber } from './maya/numbers.ts';
import { parse, type Choice, type Part } from './messageParser.ts';
import { oracleNumber } from './oracle-bone/numbers.ts';
import type { NumberWriter } from './ownNumbers.ts';
import { runicNumber } from './runes/numbers.ts';

/** What a message is filled in with, by name. */
export type Values = Record<string, string | number>;

// Made once and used again: texts by themselves, Intl's formatters by their language.
const parsed = new Map<string, Part[]>();
const plurals = new Map<string, Intl.PluralRules>();
const digits = new Map<string, Intl.NumberFormat>();
const numbers = new Map<string, Intl.NumberFormat>();

/** What a cache has under a key; made at the first request. */
function cached<T>(cache: Map<string, T>, key: string, make: () => T): T {
  let made = cache.get(key);
  if (made === undefined) {
    made = make();
    cache.set(key, made);
  }
  return made;
}

/** The languages whose numbers no browser knows. */
export const OWN_NUMBERS: Partial<Record<string, NumberWriter>> = {
  'egy-Egyp': egyptianNumber,
  'sux-Xsux': sumerianNumber,
  'akk-Xsux': akkadianNumber,
  'yua-Maya': mayaNumber,
  'en-Brai': englishBrailleNumber,
  'th-Brai': thaiBrailleNumber,
  'och-x-early': oracleNumber,
  'och-x-late': oracleNumber,
  'got-Runr': runicNumber,
  'ang-Runr': runicNumber,
  'non-Runr-x-long': runicNumber,
  'non-Runr-x-short': runicNumber,
  'non-Runr-x-stavelos': runicNumber,
  'non-Runr-x-medieval': runicNumber,
};

/** A number the way the language writes it, with a fixed count of decimals if one is given. */
export function writeNumber(value: number, lang: string, decimals?: number): string {
  const own = OWN_NUMBERS[lang];
  if (own) return own(value, decimals);
  const options = { minimumFractionDigits: decimals, maximumFractionDigits: decimals };
  const formatter = cached(numbers, `${lang}/${decimals}`, () => new Intl.NumberFormat(numberLocales(lang), options));
  return formatter.format(value);
}

/** As many as every browser allows: a number in a text is not rounded. */
const ALL_DECIMALS = 20;

/** A number inside a text, without points or spaces between its thousands. */
function writeDigits(value: number, lang: string): string {
  const own = OWN_NUMBERS[lang];
  if (own) return own(value);
  const options = { useGrouping: false, maximumFractionDigits: ALL_DECIMALS };
  return cached(digits, lang, () => new Intl.NumberFormat(numberLocales(lang), options)).format(value);
}

/** What stands between the items of a list in scripts that do not use the comma of the Latin one. */
const COMMAS: Partial<Record<string, string>> = {
  ...Object.fromEntries(
    [
      ...['ar', 'ar-x-kufic', 'ar-Syrc', 'dv', 'el-Cprt', 'fa', 'ha-Arab', 'id-Arab', 'ky-Arab', 'ky-Orkh', 'sw-Arab'],
      'ur',
    ].map((lang) => [lang, '، ']),
  ),
  'fa-Mani': '𐫴 ',
  'su-Java': '꧈ ',
  ja: '、',
  ti: '፣ ',
  yue: '、',
};

/** Items one after another, as in “gate 2, 3”. */
export const writeList = (items: readonly string[], lang: string): string =>
  items.join(COMMAS[lang] ?? (lang.includes('-Runr') ? '᛫ ' : ', '));

/** The message with its values filled in, by the rules of `lang`. */
export function format(message: string, values: Values, lang: string): string {
  return formatParts<string>(message, values, lang, (parts) => parts.join('')).join('');
}

/** The option for a value: by its name, an exact number first, or else by the plural rules. */
function optionFor({ kind, options, other }: Choice, value: unknown, lang: string): Part[] {
  if (kind === 'select') return options.get(String(value)) ?? other;
  const exact = options.get(`=${value}`);
  if (exact) return exact;
  const rules = cached(plurals, lang, () => new Intl.PluralRules(pluralLocales(lang)));
  return options.get(rules.select(Number(value))) ?? other;
}

/** Neighboring strings as one. */
function joinStrings<T>(parts: readonly (string | T)[]): (string | T)[] {
  const joined: (string | T)[] = [];
  for (const part of parts) {
    const last = lastOf(joined);
    if (typeof part === 'string' && typeof last === 'string') joined[joined.length - 1] = last + part;
    else joined.push(part);
  }
  return joined;
}

/**
 * The same for a page: a value may be anything the page can draw, such as a link, and `bold` draws
 * bold text. Neighboring strings come back as one.
 */
export function formatParts<T>(
  message: string,
  values: Record<string, string | number | T>,
  lang: string,
  bold: (parts: (string | T)[]) => T,
): (string | T)[] {
  if (!/[{<]/.test(message)) return [message];
  const writePart = (part: Part): (string | T)[] => {
    if (typeof part === 'string') return [part];
    if (part.kind === 'bold') return [bold(write(part.parts))];
    const value = values[part.name];
    if (value === undefined) return [`{${part.name}}`];
    if (part.kind === 'value') return [typeof value === 'number' ? writeDigits(value, lang) : value];
    return write(optionFor(part, value, lang));
  };
  const write = (parts: readonly Part[]) => joinStrings(parts.flatMap(writePart));
  return write(cached(parsed, message, () => parse(message)));
}
