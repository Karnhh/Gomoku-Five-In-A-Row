// Dhivehi in Latin letters, as the government of the Maldives laid them down in 1976 ("Malé Latin") and as people
// still write them in chats and on signs. Thaana marks every vowel, so the texts can be spelled by rules.
import { firstLetters, upper } from '../capitals.ts';

const CONSONANTS = new Map(
  Object.entries({
    ...{ ހ: 'h', ށ: 'sh', ނ: 'n', ރ: 'r', ބ: 'b', ޅ: 'lh', ކ: 'k', އ: '', ވ: 'v', މ: 'm', ފ: 'f', ދ: 'dh' },
    ...{ ތ: 'th', ލ: 'l', ގ: 'g', ޏ: 'gn', ސ: 's', ޑ: 'd', ޒ: 'z', ޓ: 't', ޔ: 'y', ޕ: 'p', ޖ: 'j', ޗ: 'ch' },
    // letters with dots, for words from Arabic
    ...{ ޙ: 'h', ޚ: 'kh', ޜ: 'zh', ޢ: '’', ޣ: 'gh', ޥ: 'w', ޛ: 'dh', ޠ: 't', ޡ: 'z', ޘ: 'th', ޤ: 'q', ޞ: 's' },
    ...{ ޟ: 'l', ޝ: 'sh' },
  }),
);
const VOWELS = new Map(['a', 'aa', 'i', 'ee', 'u', 'oo', 'e', 'ey', 'o', 'oa'].map((v, i) => [0x07a6 + i, v]));
/** Sits on a consonant without a vowel. */
const SUKUN = '\u07b0';

/** What a consonant without a vowel becomes. Some are no longer heard as written: "އެއް" is "eh", "ރަތް" is "raiy". */
function closing(letter: string, next: string | undefined): string {
  if (letter === 'ތ') return 'iy';
  if (letter !== 'އ' && letter !== 'ށ') return CONSONANTS.get(letter)!;
  // it doubles the consonant behind it, except a nasal one
  const doubled = letter === 'އ' && next && !/[ނމއހ]/.test(next) ? CONSONANTS.get(next) : undefined;
  return doubled ?? 'h';
}

const SYLLABLE = /([\u0780-\u07a5\u07b1])([\u07a6-\u07b0]?)(?=([\u0780-\u07a5\u07b1]?))/gu;

/** One word of Thaana. A hyphen parts vowels that would be read as one: "އެއީ" is "e-ee". */
function wordToLatin(word: string): string {
  let latin = '';
  for (const [, letter, sign, next] of word.matchAll(SYLLABLE)) {
    const vowel = VOWELS.get(sign.codePointAt(0) ?? 0);
    if (!vowel) {
      const end = closing(letter, sign === SUKUN ? next || undefined : undefined);
      latin += latin.endsWith('i') && end === 'iy' ? 'y' : end;
      continue;
    }
    const start = CONSONANTS.get(letter)!;
    const last = latin.at(-1) ?? '';
    const joins = !start && (last + vowel[0]).match(/aa|ee|oo|oa|ey|ye|ya|yi|yo|yu/);
    latin += (joins ? '-' : '') + start + vowel;
  }
  return latin;
}

/** Terms that Thaana spells by their sound. In Latin letters they look as they do in books. */
const NAMES: Record<string, string> = {
  މިނިމެކްސް: 'minimax',
  ނެގަމެކްސް: 'negamax',
  ނިއުރަލް: 'neural',
  ސިމްބޮލިކް: 'symbolic',
  'ނިއުރޯ-ސިމްބޮލިކް': 'Neuro-Symbolic',
  ހޯމޯގްރަފީ: 'homography',
  'ޓިކް-ޓެކް-ޓޯ': 'Tic-Tac-Toe',
  އަލްގޯރިތަމް: 'algorithm',
  ޕެރަނޮއިޑް: 'paranoid',
  ގޯ: 'Go',
  ހައިރޮގްލިފްފް: 'hieroglyph',
  'ލައި ސޫ ތައި': 'Lai Sue Thai',
  'ރާމް ކަމްހެނގް': 'Ram Khamhaeng',
};
const LETTER = '[\u0780-\u07b1]';
/** The longest first: "Neuro-Symbolic" before "symbolic". */
const NAME_OR_WORD = new RegExp(
  `(?<!${LETTER})(?:${Object.keys(NAMES)
    .sort((a, b) => b.length - a.length)
    .join('|')})(?!${LETTER})|${LETTER}+`,
  'gu',
);

const SIGNS = { '،': ',', '؛': ';', '؟': '?', '→': '←', '←': '→' } as const;

/** In Latin letters, from left to right, with capitals where a sentence starts. */
export function toLatin(text: string, english = ''): string {
  const turned = text.replace(/[\u2066\u2069]/g, '').replace(/[،؛؟→←]/g, (sign) => SIGNS[sign as keyof typeof SIGNS]);
  const starts = new Set([...turned.matchAll(firstLetters(english, LETTER))].map((match) => match.index));
  return turned.replace(NAME_OR_WORD, (word, at: number) => {
    const latin = NAMES[word] ?? wordToLatin(word);
    return starts.has(at) ? latin.replace(/^\p{L}/u, upper) : latin;
  });
}
