// Stone colours for up to 8 players. 1 and 2 stay black and white, so a 3–8 player
// game reads like the two-player one with more colours added.

/** [Thai, English] colour name of player p's stones (index 0 unused). */
export const STONE_NAMES: readonly (readonly [string, string])[] = [
  ['', ''],
  ['ดำ', 'Black'],
  ['ขาว', 'White'],
  ['แดง', 'Red'],
  ['น้ำเงิน', 'Blue'],
  ['เขียว', 'Green'],
  ['ม่วง', 'Purple'],
  ['ส้ม', 'Orange'],
  ['ฟ้า', 'Cyan'],
];

/** Light stones get dark marks and numbers on them; the others get white ones. */
export const isLightStone = (p: number): boolean => p === 2 || p === 7 || p === 8;

/** CSS class of player p's stones: black and white as before, p3…p8 for the rest. */
export const stoneClass = (p: number): string =>
  p === 1 ? 'black' : p === 2 ? 'white' : `color p${p}${isLightStone(p) ? ' light' : ''}`;
