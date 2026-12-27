// Turns a message from locales/ into text. Messages use the standard ICU syntax, the part of it
// this site needs:
//   {name}                                          a value
//   {n, plural, one {# move} other {# moves}}       by the language's own plural rules; # is n
//   {n, plural, =0 {none} other {#}}                =0, =1 … match an exact number first
//   {who, select, you {win} other {wins}}           by a word the code passes in
//   <b>Clock</b>                                    bold; no other tag is allowed
// A brace meant as text is quoted: '{'.
import { akkadianNumber, sumerianNumber } from './cuneiform/numbers.ts';
import { egyptianNumber } from './egyptian/numbers.ts';
import { numberLocales, pluralLocales } from './languages.ts';
import { mayaNumber } from './maya/numbers.ts';
import { oracleNumber } from './oracle-bone/numbers.ts';
import { runicNumber } from './runes/numbers.ts';

export type Values = Record<string, string | number>;

interface Argument {
  name: string;
  kind: 'value' | 'plural' | 'select';
  options: Record<string, Part[]>;
}
interface Bold {
  kind: 'bold';
  parts: Part[];
}
type Part = string | Argument | Bold;

/** A # inside a plural: the number itself. */
const NUMBER = '#';

export function parse(message: string): Part[] {
  let at = 0;
  const fail = (what: string): never => {
    throw new Error(`${what} at ${at} in message: ${message}`);
  };
  const skip = () => {
    while (/\s/.test(message[at] ?? '')) at++;
  };
  /** Reads up to one of the given characters. */
  const word = (ends: string) => {
    const start = at;
    while (at < message.length && !ends.includes(message[at])) at++;
    return message.slice(start, at).trim();
  };

  /** Reads up to the character sequence that closes this part, or to the end. */
  function parts(plural: string | null, close: '}' | '</b>' | ''): Part[] {
    const out: Part[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push(text);
      text = '';
    };
    while (at < message.length) {
      const c = message[at];
      if (close && message.startsWith(close, at)) break;
      if (c === "'" && /[{}]/.test(message[at + 1] ?? '') && message[at + 2] === "'") {
        text += message[at + 1];
        at += 3;
      } else if (c === '{') {
        flush();
        at++;
        out.push(argument());
      } else if (c === '}') {
        fail('Unexpected }');
      } else if (message.startsWith('<b>', at)) {
        flush();
        at += 3;
        out.push({ kind: 'bold', parts: parts(plural, '</b>') });
        if (!message.startsWith('</b>', at)) fail('Missing </b>');
        at += 4;
      } else if (c === '<' && /^<\/?[a-z]+>/i.test(message.slice(at))) {
        fail('Unexpected tag');
      } else if (c === NUMBER && plural) {
        flush();
        out.push({ name: plural, kind: 'value', options: {} });
        at++;
      } else {
        text += c;
        at++;
      }
    }
    flush();
    return out;
  }

  function argument(): Argument {
    const name = word(',}');
    if (!/^\w+$/.test(name)) fail('Bad value name');
    if (message[at] === '}') {
      at++;
      return { name, kind: 'value', options: {} };
    }
    at++;
    const kind = word(',}');
    if (kind !== 'plural' && kind !== 'select') return fail(`Unknown kind "${kind}"`);
    at++;
    const options: Argument['options'] = Object.create(null);
    for (skip(); message[at] !== '}'; skip()) {
      const option = word('{}');
      if (!option || message[at] !== '{') fail('Unfinished option');
      at++;
      if (option in options) fail(`Duplicate option "${option}"`);
      options[option] = parts(kind === 'plural' ? name : null, '}');
      if (message[at] !== '}') fail('Missing }');
      at++;
    }
    if (!options.other) fail('Missing "other"');
    at++;
    return { name, kind, options };
  }

  return parts(null, '');
}

const parsed = new Map<string, Part[]>();
const plurals = new Map<string, Intl.PluralRules>();
const digits = new Map<string, Intl.NumberFormat>();
const numbers = new Map<string, Intl.NumberFormat>();

/** Reuse parsed texts and Intl formatters across renders. */
function cached<T>(cache: Map<string, T>, key: string, make: () => T): T {
  let made = cache.get(key);
  if (made === undefined) {
    made = make();
    cache.set(key, made);
  }
  return made;
}

/** The languages whose numbers no browser knows. */
export const OWN_NUMBERS: Partial<Record<string, (n: number, decimals?: number) => string>> = {
  'egy-Egyp': egyptianNumber,
  'sux-Xsux': sumerianNumber,
  'akk-Xsux': akkadianNumber,
  'yua-Maya': mayaNumber,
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
export function writeNumber(n: number, lang: string, decimals?: number): string {
  return (
    OWN_NUMBERS[lang]?.(n, decimals) ??
    cached(
      numbers,
      `${lang}/${decimals}`,
      () =>
        new Intl.NumberFormat(numberLocales(lang), {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        }),
    ).format(n)
  );
}

/** What stands between the items of a list in scripts that do not use the comma of the Latin one. */
const COMMAS: Partial<Record<string, string>> = {
  ...Object.fromEntries(['ar', 'ar-x-kufic', 'ar-Syrc', 'dv', 'fa', 'ur'].map((lang) => [lang, '، '])),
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
  const show = (v: string | number | T) =>
    typeof v !== 'number'
      ? v
      : (OWN_NUMBERS[lang]?.(v) ??
        cached(
          digits,
          lang,
          () => new Intl.NumberFormat(numberLocales(lang), { useGrouping: false, maximumFractionDigits: 20 }),
        ).format(v));
  const write = (list: Part[]): (string | T)[] =>
    list
      .flatMap((part): (string | T)[] => {
        if (typeof part === 'string') return [part];
        if (part.kind === 'bold') return [bold(write(part.parts))];
        const value = values[part.name];
        if (value === undefined) return [`{${part.name}}`];
        if (part.kind === 'value') return [show(value)];
        const rule =
          part.kind === 'select'
            ? String(value)
            : part.options[`=${value}`]
              ? `=${value}`
              : cached(plurals, lang, () => new Intl.PluralRules(pluralLocales(lang))).select(Number(value));
        return write(part.options[rule] ?? part.options.other);
      })
      .reduce<(string | T)[]>((out, part) => {
        const last = out.at(-1);
        if (typeof part === 'string' && typeof last === 'string') out[out.length - 1] = last + part;
        else out.push(part);
        return out;
      }, []);
  return write(cached(parsed, message, () => parse(message)));
}

/** The names of the values a message uses, for checking translations against each other. */
export function valueNames(message: string): string[] {
  const names = new Set<string>();
  const visit = (list: Part[]) =>
    list.forEach((part) => {
      if (typeof part === 'string') return;
      if (part.kind === 'bold') return visit(part.parts);
      names.add(part.name);
      Object.values(part.options).forEach(visit);
    });
  visit(parse(message));
  return [...names].sort();
}
