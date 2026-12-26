// Finds a language by what a visitor types in the menu.
import { withoutAccents } from '@gomoku/shared/text';
import { searchKey } from './lai-sue-thai/spelling.ts';
import { languageName, type Language } from './languages.ts';

const plain = (text: string) => withoutAccents(text).trim();

interface SearchEntry<T> {
  language: T;
  code: string;
  names: string[];
  thai: string[];
}

/** Normalize names once for a set of readers, then keep menu order within each match group. */
export class LanguageSearch<T extends Language> {
  private readonly entries: SearchEntry<T>[];

  constructor(list: readonly T[], readers: readonly string[]) {
    const distinct = [...new Set(readers)];
    this.entries = list.map((language) => {
      const labels = [language.name, language.meaning, ...distinct.map((r) => languageName(language.code, r))];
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
      if (code === query) exact.push(language);
      else if (names.some((n) => n.startsWith(query)) || (old && thai.some((n) => n.startsWith(old))))
        starts.push(language);
      else if (names.some((n) => n.includes(query)) || (old && thai.some((n) => n.includes(old))))
        contains.push(language);
    }
    return [...exact, ...starts, ...contains];
  }
}
