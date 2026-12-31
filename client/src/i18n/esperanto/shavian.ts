// Esperanto in Shavian, the alphabet named after Bernard Shaw, in the arrangement that John Wesley Starling made for it,
// "La Ŝava Alfabeto". Both write one letter for one sound, so every letter has its own; o and u, j and ŭ are the
// other way round than in English, and m and n have the letters of two of its vowels.
import { inRows, LetterTable } from '../letterTable.ts';
import { spelledWords } from '../spelledWords.ts';

const SHAVIAN = new LetterTable(
  'Shavian',
  inRows(
    'a b c ĉ d e f g ĝ h ĥ i j ĵ k l m n o p r s ŝ t u ŭ v z',
    '𐑨 𐑚 𐑔 𐑗 𐑛 𐑧 𐑓 𐑜 𐑡 𐑣 𐑙 𐑦 𐑢 𐑠 𐑒 𐑤 𐑫 𐑵 𐑩 𐑐 𐑮 𐑕 𐑖 𐑑 𐑪 𐑘 𐑝 𐑟',
  ),
);

/** Letters that Esperanto has only in names: "Loy". A name loses its accents too: "Duployé". */
const FOREIGN: Record<string, string> = { q: 'k', w: 'ŭ', x: 'ks', y: 'j' };

/** A word in small letters that Esperanto has. */
const ownLetters = (name: string): string =>
  name
    .toLowerCase()
    .replace(/[^a-zĉĝĥĵŝŭ]/gu, (letter) => letter.normalize('NFD')[0])
    .replace(/[qwxy]/g, (letter) => FOREIGN[letter]);

/** An Esperanto text in Shavian. */
export const inShavian = spelledWords('\\w+', (word) => SHAVIAN.spell(ownLetters(word)));
