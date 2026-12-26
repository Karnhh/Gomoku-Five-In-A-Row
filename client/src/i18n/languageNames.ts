// What the readers of one language call the others: "อังกฤษ" for English in Thai.
import { allLanguages, type Language } from './catalog.ts';
import { isEnglish } from './languages.ts';
import type { Messages } from './messageStore.ts';

/** The English names that browsers lack. */
const ENGLISH = new Map(allLanguages.map(({ code, ...entry }: Language) => [code, entry.english]));

/** Asked in a language it does not know, a browser would answer in its own: then it is not asked at all. */
function browserNames(reader: string): Intl.DisplayNames | undefined {
  try {
    if (!Intl.DisplayNames.supportedLocalesOf(reader).length) return undefined;
    return new Intl.DisplayNames([reader], { type: 'language', fallback: 'none' });
  } catch {
    return undefined; // not a language tag
  }
}

/** The site's own names go first: Chrome lacks many small languages. */
export class LanguageNames {
  private readonly own: Messages;
  private readonly english: boolean;
  private readonly browser: Intl.DisplayNames | undefined;

  /** `texts` are those of the reader's language, whose names.json has the names that browsers lack. */
  constructor(reader: string, texts: Messages = {}) {
    this.own = texts;
    this.english = isEnglish(reader);
    this.browser = browserNames(reader);
  }

  /** The name of a language, or undefined if neither the site nor the browser knows one. */
  of(code: string): string | undefined {
    const ours = this.own[`names.${code}`] ?? (this.english ? ENGLISH.get(code) : undefined);
    if (ours) return ours;
    try {
      return this.browser?.of(code);
    } catch {
      return undefined; // not a language tag
    }
  }
}
