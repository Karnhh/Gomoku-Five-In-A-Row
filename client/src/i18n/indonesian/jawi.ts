// Indonesian in Jawi, the Arabic letters of the Malay world. Letters, treaties and newspapers of the islands were in it
// until the schools of the 20th century, and religious books still are. Its vowels follow habit more than rules, so
// roots.json has how each root is written; what is put before and behind a root is written here.
import { signFor } from '../letterTable.ts';
import { turned } from '../rightToLeft.ts';
import { spelledWords } from '../spelledWords.ts';
import roots from './roots.json' with { type: 'json' };

const ROOTS: ReadonlyMap<string, string> = new Map(Object.entries(roots));

/** What stands before a root, the longest first. */
// prettier-ignore
const BEFORE = new Map(
  Object.entries({
    meng: 'مڠ', meny: 'مڽ', mem: 'مم', men: 'من', me: 'م',
    peng: 'ڤڠ', peny: 'ڤڽ', pem: 'ڤم', pen: 'ڤن', pel: 'ڤل', per: 'ڤر', pe: 'ڤ',
    ber: 'بر', bel: 'بل', be: 'ب', ter: 'تر', te: 'ت', di: 'د', ke: 'ک', se: 'س',
  }),
);
/** The first letter of a root that melts into the nasal before it: "me" + "tulis" is "menulis". */
// prettier-ignore
const MELTED: Record<string, string> = {
  mem: 'p', pem: 'p', men: 't', pen: 't', meng: 'k', peng: 'k', meny: 's', peny: 's',
};
/** What is put behind a whole word. */
const BEHIND: Record<string, string> = { nya: 'ڽ', lah: 'له', kah: 'که', pun: 'ڤون' };
/** Stands for a word that is said again. */
const TWICE = '٢';

/** A word or a part of one that is known. */
interface Stem {
  latin: string;
  jawi: string;
  /** How many letters of the root itself are in it. */
  known: number;
}

/** The one with the longest root. */
const longest = (stems: readonly (Stem | undefined)[]): Stem | undefined =>
  stems.reduce((best, stem) => (stem && stem.known > (best?.known ?? 0) ? stem : best), undefined);

/** A root that begins with a vowel, behind the prefix. */
function joined(prefix: string, { latin, jawi }: Stem): string {
  if (!jawi.startsWith('ا')) return jawi;
  const rest = jawi.slice(1);
  if (/^(?:di|ke|se)$/.test(prefix)) return (latin.startsWith('i') ? 'إ' : 'أ') + rest;
  // the nasal carries the vowel; an a is only written in an open syllable
  const isClosed = /^a(?!ng[aiueo]|ny|kh)[^aiueo]{2}/.test(latin);
  return /ng$/.test(prefix) && (isClosed || /^[iuo]/.test(latin)) ? rest : jawi;
}

/** The word without what stands before its root. */
function withPrefix(latin: string): Stem | undefined {
  const stems = [...BEFORE].map(([prefix, sign]) => {
    if (!latin.startsWith(prefix)) return undefined;
    const rest = latin.slice(prefix.length);
    const whole = rest ? stemOf(rest) : undefined;
    const melted = rest && prefix in MELTED ? stemOf(MELTED[prefix] + rest) : undefined;
    return longest([
      whole && { latin, jawi: sign + joined(prefix, whole), known: whole.known },
      melted && { latin, jawi: sign + melted.jawi.slice(1), known: melted.known },
    ]);
  });
  return longest(stems);
}

/** A stem whose last a is not written gets it when "-an", "-kan" or "-i" follows. */
const withLastVowel = ({ latin, jawi }: Stem): string => jawi + (latin.endsWith('a') && !jawi.endsWith('ا') ? 'ا' : '');

/** The sign of a suffix, by the vowel at the end of the stem. */
function suffixOf(suffix: string, stem: string): string {
  if (suffix === 'kan') return 'کن';
  if (suffix === 'i') return /[au]$/.test(stem) ? 'ءي' : 'ي';
  if (stem.endsWith('a')) return 'ءن';
  return stem.endsWith('u') ? 'ان' : 'ن';
}

/** The word without what stands behind its root. */
function withSuffix(latin: string): Stem | undefined {
  const [, start, suffix] = /^(.{2,}?)(kan|an|i)$/.exec(latin) ?? [];
  if (!start) return undefined;
  const added = (stem: Stem | undefined, end: string): Stem | undefined =>
    stem && { latin, jawi: withLastVowel(stem) + suffixOf(end, stem.latin), known: stem.known };
  const longer = suffix === 'kan' ? added(stemOf(`${start}k`), 'an') : undefined;
  return longest([added(stemOf(start), suffix), longer]);
}

/** A word that is a root itself wins over one that is made from a root of the same length. */
const WHOLE_ROOT = 0.5;

/** A root, or a word made from one; the longest root wins. Undefined if no root is known. */
function stemOf(latin: string): Stem | undefined {
  const root = ROOTS.get(latin);
  if (root) return { latin, jawi: root, known: latin.length + WHOLE_ROOT };
  return longest([withSuffix(latin), withPrefix(latin)]);
}

/** One word. */
function inSigns(word: string): string {
  const latin = word.toLowerCase();
  const stem = stemOf(latin);
  if (stem) return stem.jawi;
  const [, start, clitic] = /^(.+)(nya|lah|kah|pun)$/.exec(latin) ?? [];
  if (!start) throw new Error(`indonesian/roots.json lacks "${word}"`);
  return inSigns(start) + BEHIND[clitic];
}

/** A word that is said twice has a 2 instead of the second time: "langkah-langkahnya". */
function repeated(words: string): string {
  const [first, second] = words.toLowerCase().split('-');
  if (!second) return inSigns(words);
  const starts = Array.from(second, (_, at) => second.slice(0, second.length - at));
  const same = starts.find((start) => start.length > 2 && first.endsWith(start));
  if (!same) return `${inSigns(first)}-${inSigns(second)}`;
  const rest = second.slice(same.length);
  return inSigns(first) + TWICE + (rest && signFor(rest, new Map(Object.entries({ ...BEHIND, an: 'ن' }))));
}

const spelled = spelledWords('\\w+(?:-\\w+)?', repeated);

/** "Ke-4", the fourth: the name of a model looks like it. */
const ORDINAL = /\bke(?=-\d)/g;

/** An Indonesian text in Jawi. */
export const inJawi = (text: string): string => turned(spelled(text.replace(ORDINAL, inSigns)));
