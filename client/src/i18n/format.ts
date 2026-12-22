// Turns a message from locales/ into text. Messages use the standard ICU syntax, the part of it
// this site needs:
//   {name}                                          a value
//   {n, plural, one {# move} other {# moves}}       by the language's own plural rules; # is n
//   {n, plural, =0 {none} other {#}}                =0, =1 … match an exact number first
//   {who, select, you {win} other {wins}}           by a word the code passes in
// A brace meant as text is quoted: '{'.

export type Values = Record<string, string | number>;

interface Argument {
  name: string;
  kind: 'value' | 'plural' | 'select';
  options: Record<string, Part[]>;
}
type Part = string | Argument;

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

  function parts(plural: string | null, nested: boolean): Part[] {
    const out: Part[] = [];
    let text = '';
    const flush = () => {
      if (text) out.push(text);
      text = '';
    };
    while (at < message.length) {
      const c = message[at];
      if (c === "'" && /[{}]/.test(message[at + 1] ?? '') && message[at + 2] === "'") {
        text += message[at + 1];
        at += 3;
      } else if (c === '{') {
        flush();
        at++;
        out.push(argument());
      } else if (c === '}') {
        if (!nested) fail('Unexpected }');
        break;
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
    const options: Argument['options'] = {};
    for (skip(); message[at] !== '}'; skip()) {
      const option = word('{}');
      if (!option || message[at] !== '{') fail('Unfinished option');
      at++;
      options[option] = parts(kind === 'plural' ? name : null, true);
      if (message[at] !== '}') fail('Missing }');
      at++;
    }
    if (!options.other) fail('Missing "other"');
    at++;
    return { name, kind, options };
  }

  return parts(null, false);
}

const parsed = new Map<string, Part[]>();
const plurals = new Map<string, Intl.PluralRules>();
const digits = new Map<string, Intl.NumberFormat>();

/** Makes one of something per language, once. */
function perLang<T>(cache: Map<string, T>, lang: string, make: () => T): T {
  let made = cache.get(lang);
  if (!made) cache.set(lang, (made = make()));
  return made;
}

/** The message with its values filled in, by the rules of `lang`. */
export function format(message: string, values: Values, lang: string): string {
  if (!message.includes('{')) return message;
  const show = (v: string | number) =>
    typeof v === 'string'
      ? v
      : perLang(
          digits,
          lang,
          () => new Intl.NumberFormat(lang, { useGrouping: false, maximumFractionDigits: 20 }),
        ).format(v);
  const write = (list: Part[]): string =>
    list
      .map((part) => {
        if (typeof part === 'string') return part;
        const value = values[part.name];
        if (value === undefined) return `{${part.name}}`;
        if (part.kind === 'value') return show(value);
        const rule =
          part.kind === 'select'
            ? String(value)
            : part.options[`=${value}`]
              ? `=${value}`
              : perLang(plurals, lang, () => new Intl.PluralRules(lang)).select(Number(value));
        return write(part.options[rule] ?? part.options.other);
      })
      .join('');
  return write(perLang(parsed, message, () => parse(message)));
}

/** The names of the values a message uses, for checking translations against each other. */
export function valueNames(message: string): string[] {
  const names = new Set<string>();
  const visit = (list: Part[]) =>
    list.forEach((part) => {
      if (typeof part === 'string') return;
      names.add(part.name);
      Object.values(part.options).forEach(visit);
    });
  visit(parse(message));
  return [...names].sort();
}
