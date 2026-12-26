// Finds a language by what a visitor types in the menu.
import { withoutAccents } from '@gomoku/shared/text';
import { searchKey } from './lai-sue-thai/spelling.ts';
import type { LanguageNames } from './languageNames.ts';
import type { Language } from './languages.ts';

/** Ignores case and accents, so "turkce" finds Türkçe. */
const plain = (text: string) => withoutAccents(text).trim();

interface SearchEntry<T> {
  language: T;
  code: string;
  names: string[];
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

  find(typed: string): T[] {
    const query = plain(typed);
    if (!query) return this.entries.map((e) => e.language);
    const old = searchKey(query);
    const exact: T[] = [];
    const starts: T[] = [];
    const contains: T[] = [];
    for (const { language, code, names, thai } of this.entries) {
      if (code === query || code.startsWith(`${query}-`)) exact.push(language);
      else if (names.some((n) => n.startsWith(query)) || (old && thai.some((n) => n.startsWith(old))))
        starts.push(language);
      else if (names.some((n) => n.includes(query)) || (old && thai.some((n) => n.includes(old))))
        contains.push(language);
    }
    return [...exact, ...starts, ...contains];
  }
}
