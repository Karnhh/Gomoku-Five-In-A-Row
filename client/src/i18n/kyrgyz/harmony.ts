// Kyrgyz words have vowels of the back of the mouth or of the front, and some of their consonants follow them. Two of
// the scripts it has been written in show that in the consonant.

const isVowel = (letter: string): boolean => /[аеёиоөуүыэюя]/u.test(letter);
const isFront = (vowel: string): boolean => /[эеөүи]/u.test(vowel);

/** Whether the vowel nearest to a consonant, first behind it and then before it, is one of the front. */
export function isBesideFront(letters: readonly string[], at: number): boolean {
  const near = letters.slice(at + 1).find(isVowel) ?? letters.slice(0, at).reverse().find(isVowel);
  return near !== undefined && isFront(near);
}
