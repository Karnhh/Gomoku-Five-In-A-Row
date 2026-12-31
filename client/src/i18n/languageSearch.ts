// Finds a language by what a visitor types in the menu.
import { withoutAccents } from '@gomoku/shared/text';
import { searchKey } from './lai-sue-thai/spelling.ts';
import type { LanguageNames } from './languageNames.ts';
import type { Language } from './languages.ts';

/** Ignores case and accents, so "turkce" finds Türkçe. */
const plain = (text: string) => withoutAccents(text).trim();

/** A language with all it can be found by. */
interface SearchEntry<T> {
  language: T;
  code: string;
  names: string[];
  /** those of the names that are in Thai letters, in one spelling */
  thai: string[];
}

/**
 * The languages that match what was typed: a code ("zgh" finds all its scripts), the language's own name, or
 * its name in the words of any reader. The names are brought to one form once; matches of the same kind keep
 * the order of the menu.
 */
export class LanguageSearch<T extends Language> {
  private readonly entries: SearchEntry<T>[];

  constructor(list: readonly T[], readers: readonly LanguageNames[]) {
    this.entries = list.map((language) => {
      const labels = [language.name, ...readers.map((reader) => reader.of(language.code))];
      const names = [...new Set(labels.flatMap((name) => (name ? [plain(name)] : [])))];
      // Either spelling of Thai finds a name in the other.
      const thai = names.filter((name) => /[ก-๛\u200b\u2060]/.test(name)).map(searchKey);
      return { language, code: plain(language.code), names, thai };
    });
  }

  /** The best matches first: by code, then names that start with what was typed, then those that contain it. */
  find(typed: string): T[] {
    const query = plain(typed);
    if (!query) return this.entries.map(({ language }) => language);
    const thaiQuery = searchKey(query);
    /** Does any name, or any Thai one in its common spelling, match in this way? */
    const anyName = ({ names, thai }: SearchEntry<T>, matches: (name: string, sought: string) => boolean): boolean =>
      names.some((name) => matches(name, query)) || (thaiQuery !== '' && thai.some((name) => matches(name, thaiQuery)));
    const exact: T[] = [];
    const starts: T[] = [];
    const contains: T[] = [];
    for (const entry of this.entries) {
      const { language, code } = entry;
      if (code === query || code.startsWith(`${query}-`)) exact.push(language);
      else if (anyName(entry, (name, sought) => name.startsWith(sought))) starts.push(language);
      else if (anyName(entry, (name, sought) => name.includes(sought))) contains.push(language);
    }
    return [...exact, ...starts, ...contains];
  }
}
