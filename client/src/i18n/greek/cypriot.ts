// Greek in the syllabary of Cyprus, in which the island wrote it from the 11th to the 3rd century BC. A sign is a syllable
// that ends in a vowel. One row of signs does for k, g and kh, one for p, b and ph, and one for t, d and th; a consonant
// without a vowel borrows one from its neighbor, and an n before another consonant is left out.
import { inRows, signFor } from '../letterTable.ts';
import { turned } from '../rightToLeft.ts';
import { applied, type Rules } from '../rules.ts';
import { spelledGreek } from './words.ts';

const SIGNS = inRows(
  'a e i o u ja jo ka ke ki ko ku la le li lo lu ma me mi mo mu na ne ni no nu pa pe pi po pu ra re ri ro ru sa se si so su ta te ti to tu xa xe za zo',
  '𐠀 𐠁 𐠂 𐠃 𐠄 𐠅 𐠈 𐠊 𐠋 𐠌 𐠍 𐠎 𐠏 𐠐 𐠑 𐠒 𐠓 𐠔 𐠕 𐠖 𐠗 𐠘 𐠙 𐠚 𐠛 𐠜 𐠝 𐠞 𐠟 𐠠 𐠡 𐠢 𐠣 𐠤 𐠥 𐠦 𐠧 𐠨 𐠩 𐠪 𐠫 𐠬 𐠭 𐠮 𐠯 𐠰 𐠱 𐠷 𐠸 𐠼 𐠿',
);

/** From the letters to the sounds that the signs tell apart. */
const SOUNDS: Rules = [
  [/[άα]/g, 'a'],
  [/[έεήη]/g, 'e'],
  [/[ίιϊΐ]/g, 'i'],
  [/[όοώω]/g, 'o'],
  [/[ύυϋΰ]/g, 'u'],
  [/γ(?=[γκξχ])/g, 'n'],
  [/[κγχ]/g, 'k'],
  [/[πβφ]/g, 'p'],
  [/[τδθ]/g, 't'],
  [/λ/g, 'l'],
  [/μ/g, 'm'],
  [/ν/g, 'n'],
  [/ρ/g, 'r'],
  [/[σς]/g, 's'],
  [/ξ(?=[ae]|$)/g, 'x'],
  [/ξ/g, 'ks'],
  [/ψ/g, 'ps'],
  [/ζ(?![ao])/g, 's'],
  [/ζ/g, 'z'],
  [/([^aeiou])\1/g, '$1'],
  [/[nm](?=[kptsx])/g, ''],
  [/(?<=i)(?=[ao])/g, 'j'],
];
const VOWELS = /[aeiou]/;

/** The vowel that a consonant without one is written with. */
function borrowed(sounds: string, at: number): string {
  const [before, behind] = [sounds.slice(0, at), sounds.slice(at + 1)];
  const next = VOWELS.exec(behind)?.[0];
  const last = [...before].reverse().find((sound) => VOWELS.test(sound));
  if (!behind || !next) return 'e';
  // s, r, l and m close the syllable before them; the others begin the one behind them
  return last && VOWELS.test(before.at(-1) ?? '') && /[srlmn]/.test(sounds[at]) ? last : next;
}

/** A word syllable by syllable. */
function inSigns(word: string): string {
  const sounds = applied(SOUNDS, word.toLowerCase().normalize('NFC'));
  const syllables = [...sounds.matchAll(/([^aeiou])([aeiou])?|[aeiou]/g)].map(
    ({ 0: whole, 1: consonant, 2: vowel, index }) =>
      consonant ? consonant + (vowel ?? borrowed(sounds, index)) : whole,
  );
  return syllables.map((syllable) => signFor(syllable, SIGNS)).join('');
}

/** A Greek text in Cypriot signs. */
export const inCypriot = (text: string): string => turned(spelledGreek(text, inSigns));
