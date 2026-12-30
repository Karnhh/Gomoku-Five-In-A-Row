// Gothic in its own alphabet, which Bishop Wulfila made in the 4th century to translate the Bible. The Codex Argenteus
// has it in silver ink. Every letter is that of the usual transliteration.
import { inRows, signFor } from '../letterTable.ts';
import { spelledWords } from '../spelledWords.ts';

const LETTERS = inRows(
  'a b g d e q z h þ i k l m n j u p r s t w f x ƕ o',
  '𐌰 𐌱 𐌲 𐌳 𐌴 𐌵 𐌶 𐌷 𐌸 𐌹 𐌺 𐌻 𐌼 𐌽 𐌾 𐌿 𐍀 𐍂 𐍃 𐍄 𐍅 𐍆 𐍇 𐍈 𐍉',
)
  // letters of names and loans that the alphabet lacks
  .set('c', '𐌺')
  .set('v', '𐍅')
  .set('y', '𐍅');
/** An i at the start of a word has two dots. */
const FIRST_I = '𐌹\u0308';

/** One word. */
const inLetters = (word: string): string =>
  [...word.toLowerCase()]
    .map((letter) => signFor(letter, LETTERS))
    .join('')
    .replace(/^𐌹/u, FIRST_I);

/** A Gothic text, transliterated, in Gothic letters. */
export const inGothicLetters = spelledWords('\\w+', inLetters);
