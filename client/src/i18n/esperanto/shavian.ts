// Esperanto in Shavian, the alphabet named after Bernard Shaw, in the arrangement that John Wesley Starling made for it,
// "La Ŝava Alfabeto". Both write one letter for one sound, so every letter has its own; o and u, j and ŭ are the
// other way round than in English, and m and n have the letters of two of its vowels.
import { LetterTable } from '../letterTable.ts';
import { spelledWords } from '../spelledWords.ts';

const SHAVIAN = new LetterTable('Shavian', [
  ...zip('abcĉdefgĝhĥijĵ', '𐑨𐑚𐑔𐑗𐑛𐑧𐑓𐑜𐑡𐑣𐑙𐑦𐑢𐑠'),
  ...zip('klmnoprsŝtuŭvz', '𐑒𐑤𐑫𐑵𐑩𐑐𐑮𐑕𐑖𐑑𐑪𐑘𐑝𐑟'),
]);

function zip(letters: string, signs: string): [string, string][] {
  const written = [...signs];
  return [...letters].map((letter, i) => [letter, written[i]]);
}

/** Letters that Esperanto has only in names: "Loy". A name loses its accents too: "Duployé". */
const FOREIGN: Record<string, string> = { q: 'k', w: 'ŭ', x: 'ks', y: 'j' };
const ownLetters = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-zĉĝĥĵŝŭ]/gu, (letter) => letter.normalize('NFD')[0])
    .replace(/[qwxy]/g, (letter) => FOREIGN[letter]);

export const inShavian = spelledWords('\\w+', (word) => SHAVIAN.spell(ownLetters(word)));
