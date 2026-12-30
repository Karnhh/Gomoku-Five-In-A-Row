// Devanagari as people of the north of India type it with Latin letters, in messages and in the names of songs. It has
// no marks: a long vowel is doubled inside a word and single at its end, a retroflex letter looks like a dental one.
import { capitalsOf } from '../capitals.ts';
import { applied, type Rules } from '../rules.ts';
import englishWords from './english.json' with { type: 'json' };
import { speaker, type Speech, type Syllable } from './syllables.ts';

// prettier-ignore
const CONSONANTS: Record<string, string> = {
  क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n',
  ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n', त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n',
  प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', ळ: 'l',
  श: 'sh', ष: 'sh', स: 's', ह: 'h',
};
/** With a dot below, for sounds of Persian and for the r of the north. */
const DOTTED: Record<string, string> = { क: 'q', ख: 'kh', ग: 'gh', ज: 'z', ड: 'r', ढ: 'rh', फ: 'f' };
// prettier-ignore
const VOWELS: Record<string, string> = {
  '': 'a', 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'ृ': 'ri', 'े': 'e', 'ै': 'ai',
  'ो': 'o', 'ौ': 'au', 'ॅ': 'a', 'ॉ': 'o',
};
/** At the end of a word and before another vowel. */
const SINGLE: Record<string, string> = { 'ा': 'a', 'ी': 'i', 'ू': 'u' };

/** What happens where sounds meet in Hindi and its sisters. "~" is the nasal dot until its neighbors are known. */
export const MEETINGS: Rules = [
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

/** How one language is typed. */
export interface Habits extends Speech {
  /** Brings a text of the language into Devanagari, as it is heard. Not needed if it is written so. */
  read?: (text: string) => string;
  /** Consonants that are typed in another way. */
  sounds?: Readonly<Record<string, string>>;
  /** The same for those with a dot below. */
  dotted?: Readonly<Record<string, string>>;
  /** Vowels that are typed in another way. */
  vowels?: Readonly<Record<string, string>>;
  /** What happens where sounds meet, if it is not what is usual. */
  meetings?: Rules;
  /** Words that are not typed as they are spoken, besides those from English, in the script of the language. "*" stands for any ending. */
  words: Readonly<Record<string, string>>;
}

/** Spells the texts of one language. */
export class PopularLatin {
  private readonly read: (text: string) => string;
  private readonly spoken: (word: string) => Syllable[];
  private readonly consonants: Readonly<Record<string, string>>;
  private readonly dotted: Readonly<Record<string, string>>;
  private readonly meetings: Rules;
  private readonly vowels: Readonly<Record<string, string>>;
  /** At the end of a word and before another vowel. */
  private readonly single: Readonly<Record<string, string>>;
  private readonly words: Map<string, string>;
  /** The longest first. */
  private readonly stems: [string, string][];

  constructor({ words, sounds, dotted, vowels, meetings = MEETINGS, read = (text) => text, ...speech }: Habits) {
    this.read = read;
    this.consonants = { ...CONSONANTS, ...sounds };
    this.dotted = { ...DOTTED, ...dotted };
    this.vowels = { ...VOWELS, ...vowels };
    this.single = vowels ?? SINGLE;
    this.meetings = meetings;
    this.spoken = speaker(speech);
    const own = Object.entries(words).map(([word, spelled]) => [read(word), spelled] as const);
    this.words = new Map(
      [...Object.entries(englishWords), ...own].map(([word, spelled]) => [word.normalize('NFD'), spelled]),
    );
    this.stems = [...this.words]
      .filter(([word]) => word.endsWith('*'))
      .map(([word, spelled]): [string, string] => [word.slice(0, -1), spelled])
      .sort(([a], [b]) => b.length - a.length);
  }

  /** Spells a text of the language. The same text in English shows where it has capital letters. */
  spell(text: string, english = ''): string {
    const written = this.read(text).normalize('NFD').replaceAll('।', '.');
    const capital = capitalsOf(written, english, '[ऀ-ॿ]');
    return written.replace(WORD, (word, at: number) => capital(this.wordOf(word), at));
  }

  /** A word as the lists have it, or a stem from them with its ending, or by rules. */
  private wordOf(word: string): string {
    const known = this.words.get(word);
    if (known) return known;
    const stem = this.stems.find(([start]) => word.startsWith(start));
    if (!stem) return this.byRules(word);
    const [start, spelled] = stem;
    // the ending as it is spelled behind another syllable: "ਬੋਰਡਾਂ" boardan, "ਸਲਾਈਡਾਂ" slidan, "ক্যামেরার" camerar
    const [behind, sounds] = /^\p{M}/u.test(word.slice(start.length)) ? ['हह', 'hah'] : ['हहु', 'hahu'];
    const ending = this.byRules(behind + word.slice(start.length)).slice(sounds.length);
    return (/^[aeiou]/.test(ending) ? spelled.replace(/e$/, '') : spelled) + ending;
  }

  /** A word as it is spoken, syllable by syllable. */
  private byRules(word: string): string {
    const syllables = this.spoken(word);
    const written = syllables.map((syllable, i) => {
      const next: Syllable | undefined = syllables[i + 1];
      const { consonants, vowel, nasal } = syllable;
      const isLong = Boolean(next?.consonants) || (syllables.length === 1 && nasal); // हां haan
      const sound = vowel === null ? '' : (!isLong && this.single[vowel]) || this.vowels[vowel];
      const glide = next && !next.consonants && vowel === 'ी' ? 'y' : ''; // गोटीआं gotiyan
      return this.cluster(consonants) + sound + (nasal ? '~' : '') + glide;
    });
    return applied(this.meetings, written.join(''));
  }

  /** Consonants with nothing between them. */
  private cluster(consonants: string): string {
    const letters = consonants.match(/[^़्]़?/gu) ?? [];
    return letters.map((letter) => (letter.length > 1 ? this.dotted[letter[0]] : this.consonants[letter])).join('');
  }
}
