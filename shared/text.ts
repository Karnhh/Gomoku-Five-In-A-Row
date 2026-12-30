// Line breaks a reader would never make: a number split from what it counts ("5 | ตัว",
// "15 × | 15", "Player | 1"). keepTogether() swaps the plain space in those spots for a
// no-break space (U+00A0), which looks the same but lets the browser break only elsewhere.
// Breaks inside Thai words are left to the browser's own Thai dictionary.
// Japanese has no spaces, and a line may break almost anywhere: there an invisible word joiner
// (U+2060) between the number and its neighbor does the same.
// What single languages need on top of this is in lineBreaks.ts.
import { JOINER, LINE_RULES, NBSP, type Rule } from './lineBreaks.ts';

/** letters of the Thai block */
const TH = '\\u0E00-\\u0E7F';
/** Korean syllables */
const KO = '\\uAC00-\\uD7A3';

/** Thai words that count or measure the number before them (Thai has no spaces, so whatever follows is fine) */
const TH_UNITS = 'ตัว|ตา|คน|วินาที|นาที|วิ|ชั้น|จุด|ครั้ง|เม็ด|แถว|ช่อง|แบบ|ข้อ|รอบ|เท่า|ตำแหน่ง|ทาง|ด่าน';
/** English units, as whole words */
const EN_UNITS =
  'ms|s|px|players?|moves?|minutes?|seconds?|stones?|ply|plies|points?|rows?|times|ways?|nodes?|gates?|steps?';

/** "15 × 15", "3 – 8", "۱۵ × ۱۵": the sign and both numbers, in any digits */
const RANGE = /(\p{Nd}) ([×x–-]) (?=\p{Nd})/gu;
/** "10–14", "α–β": a line may not end in the dash */
const TIGHT_RANGE = /([\p{Nd}α]–)(?=[\p{Nd}β])/gu;
/** a number and the unit after it: "5 ตัว", "5 minutes", "1.0 วินาที" (but not "15 ใคร") */
const UNIT_AFTER = new RegExp(`(\\d) (?=(?:${TH_UNITS})|(?:${EN_UNITS})(?![A-Za-z])|%)`, 'g');
/** a word and a short number after it: "Player 1", "ผู้เล่น 8", "관문 2", "Move 21" (not times or decimals) */
const LABEL_NUMBER = new RegExp(`([A-Za-z${TH}${KO}]) (?=\\d{1,3}(?![\\d.,:]))`, 'g');

/** kana and kanji, also in Cantonese */
const JA = '\\u3041-\\u30ff\\u4e00-\\u9fff';
/** "5手", "10⁷⁰年": a number and the counter after it */
const JA_AFTER = new RegExp(`([\\d⁰¹²³⁴-⁹])(?=[${JA}])`, 'g');
/** "第3節", "ゲート1", "約10", in Cantonese "玩家1": a word that ends in katakana or leads up to a number */
const JA_BEFORE = /([第各約さ家\u30a1-\u30ff])(?=\d)/g;
/** counters of two letters, which stay whole too, in Chinese "5分钟" and "5分鐘" */
const JA_COUNTER = /(\d\u2060[手回人か番分])(?=[目所用鐘钟])/g;

/** a short ending behind digits, an abbreviation or a name: "2-ply", "3-dən", "AI-up", "Google-a", "Mac-у" */
const SHORT_ENDING =
  /((?:[\p{Nd}⁰¹²³⁴-⁹\p{Lu}]|Eval|Google)-|\p{Script=Latin}-(?=\p{Script=Cyrillic}))(?=\p{Ll}{1,4}(?!\p{L}))/gu;

/** "b = 3" in the theory, and the keys "Ctrl/Cmd + V" */
const EQUATION = /((?:^|[^\p{L}])[bkm]) = (?=\p{Nd})/gu;
const SHORTCUT = /(Cmd) \+ (?=V)/g;

/** the name of the goal, which reads as one idea: "five in a row", "5 in a row" */
const IN_A_ROW = /\b(five|5) in a row\b/gi;

/** "Black · moves first", in Egyptian also " : ": the mark ends a line, it never starts one */
const LOOSE_MARK = / ([·:])(?= )/g;
/** the same mark once it is tied to the sentence before it */
const TIED_MARK = /\u00a0[·:](?= )/g;
/** "ต่าง ๆ": nor does the Thai sign that repeats a word */
const TH_REPEAT = / (?=ๆ)/g;

/** A text without the marks on its Latin, Greek and Cyrillic letters. */
export const unmarked = (text: string): string => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/** Lower case and no accents, so "viet" finds "Việt" and "duc" finds "Đức". Thai and Indic vowel signs are kept. */
export const withoutAccents = (text: string): string => unmarked(text).toLowerCase().replace(/đ/g, 'd');

// replace() takes a text or a function; its type wants to know which.
const apply = (text: string, rules: readonly Rule[] = []): string =>
  rules.reduce((done, [pattern, replacement]) => done.replace(pattern, replacement as string), text);

/** Every language: what belongs together in a text without numbers too. */
const gluedMarks = (text: string, ownFullStop = false): string => {
  const glued = text
    .replace(IN_A_ROW, (goal) => goal.replaceAll(' ', NBSP))
    .replace(TIGHT_RANGE, `$1${JOINER}`)
    .replace(SHORTCUT, `$1${NBSP}+${NBSP}`)
    .replace(SHORT_ENDING, `$1${JOINER}`)
    .replace(LOOSE_MARK, `${NBSP}$1`)
    .replace(TH_REPEAT, NBSP);
  return ownFullStop ? glued.replace(TIED_MARK, `${JOINER}$&`) : glued;
};

/** Every number and what it counts or names. */
const gluedNumbers = (text: string, own?: readonly Rule[]): string => {
  const known = text
    .replace(RANGE, `$1${NBSP}$2${NBSP}`)
    .replace(EQUATION, `$1${NBSP}=${NBSP}`)
    .replace(UNIT_AFTER, `$1${NBSP}`)
    .replace(LABEL_NUMBER, `$1${NBSP}`);
  const joined = `$1${JOINER}`;
  return apply(known, own).replace(JA_AFTER, joined).replace(JA_BEFORE, joined).replace(JA_COUNTER, joined);
};

const HAS_NUMBER = /\p{Nd}/u;

/** Glue numbers to their neighbors (and the goal's name together) so a line never breaks inside them. */
export function keepTogether(text: string, lang = ''): string {
  const { words, numbers, ownFullStop } = LINE_RULES[lang] ?? {};
  const glued = gluedMarks(text, ownFullStop);
  return apply(HAS_NUMBER.test(glued) ? gluedNumbers(glued, numbers) : glued, words);
}

/** The same text with ordinary spaces again, for searching and comparing. */
export const plainSpaces = (text: string): string => text.replace(/\u00a0/g, ' ').replace(/[\u2060\u00ad]/g, '');
