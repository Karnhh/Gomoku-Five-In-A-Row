// Takes the messages of locales/ apart. They use the standard ICU syntax, the part of it this site needs:
//   {name}                                          a value
//   {n, plural, one {# move} other {# moves}}       by the language's own plural rules; # is n
//   {n, plural, =0 {none} other {#}}                =0, =1 … match an exact number first
//   {who, select, you {win} other {wins}}           by a word the code passes in
//   <b>Clock</b>                                    bold; no other tag is allowed
// A brace meant as text is quoted: '{'.

/** A place that a value goes to. */
interface Value {
  kind: 'value';
  name: string;
}
/** Texts of which one is shown. */
export interface Choice {
  kind: 'plural' | 'select';
  name: string;
  options: ReadonlyMap<string, Part[]>;
  /** the option for everything else */
  other: Part[];
}
/** Words in bold type. */
interface Bold {
  kind: 'bold';
  parts: Part[];
}
/** A piece of a message. */
export type Part = string | Value | Choice | Bold;

/** A # inside a plural: the number itself. */
const NUMBER = '#';
const BOLD = '<b>';
const BOLD_END = '</b>';
/** One of the braces of a message, as text. */
const QUOTED = /'[{}]'/y;
/** Any tag, allowed or not. */
const TAG = /<\/?[a-z]+>/iy;

/** Where the parts being read are: inside a choice, inside bold text, or neither. */
interface Surroundings {
  /** what ends them; nothing but the end of the message if missing */
  close?: '}' | typeof BOLD_END;
  /** the name of the number that a # stands for */
  plural?: string;
}

/** Reads one message from left to right. */
class MessageParser {
  private readonly message: string;
  /** the character that is read next */
  private at = 0;

  constructor(message: string) {
    this.message = message;
  }

  /** Reads up to the characters that close this part, or to the end. */
  parts({ close, plural }: Surroundings = {}): Part[] {
    const parts: Part[] = [];
    let text = '';
    const add = (part: Part) => {
      if (text) parts.push(text);
      text = '';
      parts.push(part);
    };
    while (this.at < this.message.length && !(close && this.isAt(close))) {
      const quoted = this.take(QUOTED);
      if (quoted) {
        text += quoted[1];
      } else if (this.isAt('{')) {
        add(this.argument());
      } else if (this.isAt(BOLD)) {
        add(this.bold(plural));
      } else if (plural && this.isAt(NUMBER)) {
        this.expect(NUMBER);
        add({ kind: 'value', name: plural });
      } else {
        text += this.plainCharacter();
      }
    }
    if (text) parts.push(text);
    return parts;
  }

  /** The next character, which has to be one of the text. */
  private plainCharacter(): string {
    if (this.isAt('}')) this.fail('Unexpected }');
    TAG.lastIndex = this.at;
    if (TAG.test(this.message)) this.fail('Unexpected tag');
    return this.message[this.at++];
  }

  /** Reads `<b>…</b>`. */
  private bold(plural?: string): Bold {
    this.expect(BOLD);
    const parts = this.parts({ close: BOLD_END, plural });
    this.expect(BOLD_END, 'Missing </b>');
    return { kind: 'bold', parts };
  }

  /** Reads what stands in braces: a value or a choice. */
  private argument(): Value | Choice {
    this.expect('{');
    const name = this.word(',}');
    if (!/^\w+$/.test(name)) this.fail('Bad value name');
    if (this.isAt('}')) {
      this.expect('}');
      return { kind: 'value', name };
    }
    this.expect(',');
    const kind = this.word(',}');
    if (kind !== 'plural' && kind !== 'select') this.fail(`Unknown kind "${kind}"`);
    this.at++;
    const options = this.options(kind === 'plural' ? name : undefined);
    const other = options.get('other') ?? this.fail('Missing "other"');
    this.expect('}');
    return { kind, name, options, other };
  }

  /** Reads the options of a choice, up to its closing brace. */
  private options(plural?: string): Choice['options'] {
    const options = new Map<string, Part[]>();
    for (this.skipSpaces(); !this.isAt('}'); this.skipSpaces()) {
      const name = this.word('{}');
      if (!name || !this.isAt('{')) this.fail('Unfinished option');
      this.expect('{');
      if (options.has(name)) this.fail(`Duplicate option "${name}"`);
      options.set(name, this.parts({ close: '}', plural }));
      this.expect('}', 'Missing }');
    }
    return options;
  }

  /** Is this what comes next? */
  private isAt(text: string): boolean {
    return this.message.startsWith(text, this.at);
  }

  /** What the pattern finds right here, if anything. */
  private take(pattern: RegExp): string | null {
    pattern.lastIndex = this.at;
    const [found] = pattern.exec(this.message) ?? [null];
    if (found) this.at += found.length;
    return found;
  }

  /** Goes on behind this text, which has to come next. */
  private expect(text: string, otherwise = `Missing ${text}`): void {
    if (!this.isAt(text)) this.fail(otherwise);
    this.at += text.length;
  }

  /** Goes on to the next character that is no space. */
  private skipSpaces(): void {
    while (/\s/.test(this.message[this.at] ?? '')) this.at++;
  }

  /** Reads up to one of the given characters. */
  private word(ends: string): string {
    const start = this.at;
    while (this.at < this.message.length && !ends.includes(this.message[this.at])) this.at++;
    return this.message.slice(start, this.at).trim();
  }

  /** Says what is wrong, and where. */
  private fail(what: string): never {
    throw new Error(`${what} at ${this.at} in message: ${this.message}`);
  }
}

/** The pieces of a message. Throws if it is not written as this file says. */
export const parse = (message: string): Part[] => new MessageParser(message).parts();

/** The names of the values a message uses, for checking translations against each other. */
export function valueNames(message: string): string[] {
  const namesIn = (part: Part): string[] => {
    if (typeof part === 'string') return [];
    if (part.kind === 'bold') return part.parts.flatMap(namesIn);
    const inside = part.kind === 'value' ? [] : [...part.options.values()].flat().flatMap(namesIn);
    return [part.name, ...inside];
  };
  return [...new Set(parse(message).flatMap(namesIn))].sort();
}
