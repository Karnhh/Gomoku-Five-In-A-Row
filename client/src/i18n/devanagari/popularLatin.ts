// Devanagari as people of the north of India type it with Latin letters, in messages and in the names of songs. It has
// no marks: a long vowel is doubled inside a word and single at its end, a retroflex letter looks like a dental one.
import { firstLetters, upper } from '../capitals.ts';
import { speaker, type Speech, type Syllable } from './syllables.ts';

const CONSONANTS: Record<string, string> = {
  ...{ क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n' },
  ...{ ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n' },
  ...{ प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', ळ: 'l' },
  ...{ श: 'sh', ष: 'sh', स: 's', ह: 'h' },
};
/** With a dot below, for sounds of Persian and for the r of the north. */
const DOTTED: Record<string, string> = { क: 'q', ख: 'kh', ग: 'gh', ज: 'z', ड: 'r', ढ: 'rh', फ: 'f' };
const VOWELS: Record<string, string> = {
  ...{ '': 'a', 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai' },
  ...{ 'ो': 'o', 'ौ': 'au', 'ॅ': 'a', 'ॉ': 'o' },
};
/** At the end of a word and before another vowel. */
const SINGLE: Record<string, string> = { 'ा': 'a', 'ी': 'i', 'ू': 'u' };

/** What happens where sounds meet. "~" is the nasal dot until its neighbors are known. */
const MEETINGS: readonly (readonly [RegExp, string])[] = [
  [/chch/g, 'cch'],
  [/(?<=[^aeiouy~])i(?=~?[auo])/g, 'y'], // गिआ gya, किउं kyun
  [/(?<=[ao])e(?![a-z])/g, 'ye'], // गए gaye
  [/~(?=[pbfm])/g, 'm'],
  [/~/g, 'n'],
  [/cch(?![a-z])/g, 'ch'],
  [/([^aeiou])\1(?=\1)/g, '$1'],
  [/([^aeiou])\1(h?)(?![a-z])/g, '$1$2'], // घट्ट ghat, मुक्ख mukh
];

/** The words of a text in Devanagari. */
const WORD = /[\u0901-\u0963\u0970-\u097f]+/gu;

export interface Habits extends Speech {
  /** Consonants that are typed in another way. */
  sounds?: Readonly<Record<string, string>>;
  /** Words from English, and others that are not typed as they are spoken. "*" stands for any ending. */
  words: Readonly<Record<string, string>>;
}

export class PopularLatin {
  readonly #spoken: (word: string) => Syllable[];
  readonly #consonants: Readonly<Record<string, string>>;
  readonly #words: Map<string, string>;
  /** The longest first. */
  readonly #stems: [string, string][];

  constructor({ words, sounds, ...speech }: Habits) {
    this.#consonants = { ...CONSONANTS, ...sounds };
    this.#spoken = speaker(speech);
    const entries = Object.entries(words).map(([word, spelled]) => [word.normalize('NFD'), spelled] as const);
    this.#words = new Map(entries);
    this.#stems = entries
      .filter(([word]) => word.endsWith('*'))
      .map(([word, spelled]): [string, string] => [word.slice(0, -1), spelled])
      .sort(([a], [b]) => b.length - a.length);
  }

  /** Spells a text in Devanagari. The same text in English shows where it has capital letters. */
  spell(text: string, english = ''): string {
    const written = text.normalize('NFD').replaceAll('।', '.');
    const capitals = new Set([...written.matchAll(firstLetters(english, '[ऀ-ॿ]'))].map(({ index }) => index));
    return written.replace(WORD, (word, at: number) => {
      const latin = this.#wordOf(word);
      return capitals.has(at) ? latin.replace(/^./, upper) : latin;
    });
  }

  #wordOf(word: string): string {
    const known = this.#words.get(word);
    if (known) return known;
    const stem = this.#stems.find(([start]) => word.startsWith(start));
    if (!stem) return this.#byRules(word);
    const [start, spelled] = stem;
    // the ending as it is spelled behind another syllable: "ਬੋਰਡਾਂ" boardan, "ਸਲਾਈਡਾਂ" slidan
    const ending = this.#byRules(`हह${word.slice(start.length)}`).slice('hah'.length);
    return (/^[aeiou]/.test(ending) ? spelled.replace(/e$/, '') : spelled) + ending;
  }

  #byRules(word: string): string {
    const syllables = this.#spoken(word);
    const written = syllables.map((syllable, i) => {
      const next = syllables[i + 1];
      const { consonants, vowel, nasal } = syllable;
      const isLong = next?.consonants || (syllables.length === 1 && nasal); // हां haan
      const sound = vowel === null ? '' : ((isLong ? undefined : SINGLE[vowel]) ?? VOWELS[vowel]);
      const glide = next && !next.consonants && vowel === 'ी' ? 'y' : ''; // गोटीआं gotiyan
      return this.#cluster(consonants) + sound + (nasal ? '~' : '') + glide;
    });
    return MEETINGS.reduce((latin, [sounds, letters]) => latin.replace(sounds, letters), written.join(''));
  }

  #cluster(consonants: string): string {
    const letters = consonants.match(/[^़्]़?/gu) ?? [];
    return letters.map((letter) => (letter.length > 1 ? DOTTED[letter[0]] : this.#consonants[letter])).join('');
  }
}
