// Dzongkha in Latin letters, as it is spoken. The script puts a dot behind every syllable and does not show where a
// word ends; Roman Dzongkha writes whole words, so words.json lists the ones of more than one syllable.
import { replaceTokens } from '../markup.ts';
import { parse } from '../tibetan/syllables.ts';
import { soundOf, WITH_ENDING } from './sounds.ts';
import { digitsFrom } from '../signs.ts';
import words from './words.json' with { type: 'json' };

/** Words of more than one syllable that are spoken like their syllables. */
const JOINED = new Set(words.joined);
/** Syllables and words that are spoken in their own way. */
const SPOKEN: Record<string, string> = words.spoken;
/** They are written together with the word in front of them. */
const ENDINGS: Record<string, string> = words.endings;
/** Behind these words "མི" is a person or "not", and no ending. */
const PARTICLES = new Set(words.particles);
/** What a sentence can end with. Between other parts of a sentence there is a comma. */
const LAST_WORDS = new Set(words.last);
/** How many syllables the longest word has. */
const LONGEST = Math.max(...[...JOINED, ...Object.keys(SPOKEN)].map((word) => word.split('་').length));

const LONG_VOWEL = 'ཱ';
const digits = digitsFrom('༠');
const MI = 'མི';
const LAS = 'ལས';

/** How one syllable sounds. */
const syllableIn = (syllable: string): string =>
  SPOKEN[syllable] ?? soundOf(parse(syllable.replace(LONG_VOWEL, '')), syllable.includes(LONG_VOWEL));

/** Two vowels do not run into each other: "’lo-ö". */
const join = (sounds: readonly string[]): string =>
  sounds.reduce((word, sound) => word + (/^[aeiouäöüâêîôû]/.test(sound) ? '-' : '') + sound);

/** The ending of "of" changes the vowel in front of it. */
const ofThe = (sound: string): string => sound.replace(/[aeiou]$/, (vowel) => WITH_ENDING[vowel]);

/** Finds the longest word that starts at `from`. */
function wordAt(syllables: readonly string[], from: number): [length: number, sound: string] {
  for (let length = Math.min(LONGEST, syllables.length - from); length > 1; length--) {
    const parts = syllables.slice(from, from + length);
    const word = parts.join('་');
    // "རྩེད་མིའི" is "རྩེད་མི" with the ending of "of"
    const base = word.replace(/འི$/, '');
    if (SPOKEN[word]) return [length, SPOKEN[word]];
    if (SPOKEN[base]) return [length, ofThe(SPOKEN[base])];
    if (JOINED.has(word) || JOINED.has(base)) {
      return [length, join(parts.map((part, i) => (i && ENDINGS[part]) || syllableIn(part)))];
    }
  }
  return [1, syllableIn(syllables[from])];
}

/** How a syllable is written if it belongs to the word in front of it. */
function endingAt(syllables: readonly string[], at: number): string | undefined {
  const [before, syllable] = [syllables[at - 1], syllables[at]];
  if (!at || (syllable === MI && PARTICLES.has(before))) return undefined;
  // "ལས" is written with a word shortened by པ, མ or ཝ: "འབདཝ་ལས" is beulä
  return ENDINGS[syllable] ?? (syllable === LAS && /[པམཝ]$/.test(before) ? syllableIn(LAS) : undefined);
}

/** Syllables with only dots between them. */
function phrase(syllables: readonly string[]): string {
  const written: string[] = [];
  for (let i = 0; i < syllables.length;) {
    const [length, sound] = wordAt(syllables, i);
    const ending = length === 1 ? endingAt(syllables, i) : undefined;
    written.push(ending ? join([...written.splice(-1), ending]) : sound);
    i += length;
  }
  return written.join(' ');
}

const LETTERS = '[\u0f40-\u0fbc\u0f0b]';
/** A part of a sentence with its mark, and what follows. */
const PART = new RegExp(`(?<letters>${LETTERS}*[\u0f40-\u0fbc])(?<mark>\u0f0b?\u0f0d?)(?=(?<next>[^])?)`, 'gu');
/** Stands in front of what was spelled here, so that a formula at the start of a sentence stays as it is. */
const SPELLED = '\u0001';
/** What can stand in front of the first letter. */
const OPENING = '(?:<b>|[(])*';

/** Capitals behind what `start` finds. */
const capital = (text: string, start: RegExp): string =>
  text.replace(start, (_, before: string, tone: string, letter: string) => before + tone + letter.toUpperCase());

/** A comma or a full stop, if the text has a mark there. */
function stopBehind(syllables: readonly string[], mark: string): string {
  if (!mark.endsWith('།')) return '';
  return LAST_WORDS.has(syllables[syllables.length - 1]) ? '.' : ',';
}

/** The English text shows with what the last sentence ends. */
function spelledParts(text: string, english: string): string {
  const lastMark = /[.?!]$/.exec(english)?.[0];
  return replaceTokens(text, PART, ({ letters = '', mark = '', next }) => {
    const syllables = letters.split('་').filter(Boolean);
    const stop = stopBehind(syllables, mark);
    const lastStop = lastMark ?? (stop && '.');
    return SPELLED + phrase(syllables) + (next ? stop : lastStop);
  });
}

/** Capitals at the start of sentences, and in labels where the English text has them. */
function withCapitals(spelled: string, english: string): string {
  const quotesLabels = /“[\p{Lu}\p{N}]/u.test(english);
  const start = `[.?!][ \\n]${OPENING}${quotesLabels ? '|“' : ''}`;
  const sentences = capital(spelled, new RegExp(`(${start})${SPELLED}(’?)(\\p{Ll})`, 'gu'));
  const isSentence = /^(?:<b>|[^\p{L}\p{N}])*[\p{Lu}\p{N}]/u.test(english);
  return isSentence ? capital(sentences, new RegExp(`^(${OPENING})${SPELLED}(’?)(\\p{Ll})`, 'u')) : sentences;
}

/** A Dzongkha text in Latin letters, with capitals and full stops where the English one has them. */
export function inRoman(text: string, english = ''): string {
  const spelled = spelledParts(digits(text), english).replaceAll('།', '.');
  return withCapitals(spelled, english).replaceAll(SPELLED, '');
}
