// Inuktitut in syllabics, as most of Nunavut writes it. One sign is a consonant with its vowel, which the way the sign
// is turned shows; a dot makes the vowel long, and a small raised sign is a consonant without one.
import { unmarked } from '@gomoku/shared/text';
import { signFor } from '../letterTable.ts';
import { applied, type Rules } from '../rules.ts';
import { spelledWords } from '../spelledWords.ts';

/** With i, ii, u, uu, a and aa, then without a vowel. */
// prettier-ignore
const SERIES: Record<string, string> = {
  '': 'ᐃᐄᐅᐆᐊᐋ',
  p: 'ᐱᐲᐳᐴᐸᐹᑉ', t: 'ᑎᑏᑐᑑᑕᑖᑦ', k: 'ᑭᑮᑯᑰᑲᑳᒃ', g: 'ᒋᒌᒍᒎᒐᒑᒡ', m: 'ᒥᒦᒧᒨᒪᒫᒻ', n: 'ᓂᓃᓄᓅᓇᓈᓐ', s: 'ᓯᓰᓱᓲᓴᓵᔅ',
  l: 'ᓕᓖᓗᓘᓚᓛᓪ', j: 'ᔨᔩᔪᔫᔭᔮᔾ', v: 'ᕕᕖᕗᕘᕙᕚᕝ', r: 'ᕆᕇᕈᕉᕋᕌᕐ', q: 'ᕿᖀᖁᖂᖃᖄᖅ', ng: 'ᖏᖐᖑᖒᖓᖔᖕ',
  nng: 'ᙱᙲᙳᙴᙵᙶᖖ', ł: 'ᖠᖡᖢᖣᖤᖥᖦ',
};
/** The vowels in the order of those rows. */
const VOWELS = ['i', 'ii', 'u', 'uu', 'a', 'aa', ''];
const SIGNS = new Map(
  Object.entries(SERIES).flatMap(([consonant, signs]) =>
    [...signs].map((sign, i): [string, string] => [consonant + VOWELS[i], sign]),
  ),
).set('h', 'ᕼ');
const SYLLABLE = /h|(nng|ng|[^aiu])?(aa|ii|uu|[aiu])?/gu;
/** Names from other languages have sounds that Inuktitut writes with the nearest one of its own. */
const BORROWED: Rules = [
  [/ph|f/g, 'v'],
  [/[cs]h|[cz](?=[ei])|z/g, 's'],
  [/(?<=[ktpdbg])h/g, ''],
  [/c/g, 'k'],
  [/x/g, 'ks'],
  [/[eê]/g, 'i'],
  [/[oô]/g, 'u'],
  [/w/g, 'u'],
  [/y(?=[aiu])/g, 'j'],
  [/y/g, 'i'],
  [/b/g, 'p'],
  [/d/g, 't'],
  [/([aiu])\1{2,}/g, '$1$1'],
];

/** How words from other languages are said. */
const SAID: Record<string, string> = { minimax: 'minimaaks', negamax: 'nigamaaks' };
/** English words that the texts use as they are. */
export const ENGLISH =
  'AI Homography homography Chess chess checkers Go ply hieroglyphs code edition nd ed lab Symbolic symbolic Neural neural Neuro neuro ushabti Thai Egypt Songkran Tanabata Halloween Loy Krathong key'.split(
    ' ',
  );

/** One word. */
function inSigns(word: string): string {
  const latin = word.toLowerCase();
  // a doubled q is a q before a k
  const heard = applied(BORROWED, unmarked(SAID[latin] ?? latin)).replaceAll('qq', 'qk');
  return heard.replace(SYLLABLE, (syllable) => syllable && signFor(syllable, SIGNS));
}

const spelled = spelledWords('\\w+', inSigns, ENGLISH.join('|'));
/** Endings of numbers: "0.3-mit". The name of a model looks like it. */
const ENDING = /(?<=\d-)[mn](?:i[tkn]?|ut)(?!\p{L})/gu;

/** An Inuktitut text in syllabics. */
export const inSyllabics = (text: string): string => spelled(text.replace(ENDING, inSigns));
