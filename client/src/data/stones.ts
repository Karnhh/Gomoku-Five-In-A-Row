// Stone colors for up to 8 players. 1 and 2 stay black and white, so a 3–8 player
// game reads like the two-player one with more colors added.

import type { MessageKey } from '../i18n/index.tsx';

/** The name of each player's stone color, player 1 first. */
const STONE_NAMES: readonly MessageKey[] = [
  'common.black',
  'common.white',
  'common.red',
  'common.blue',
  'common.green',
  'common.purple',
  'common.orange',
  'common.cyan',
];

/** The name of the color of player p's stones (1–8). */
export const stoneName = (p: number): MessageKey => STONE_NAMES[p - 1];

/** Light stones get dark marks and numbers on them; the others get white ones. */
export const isLightStone = (p: number): boolean => p === 2 || p === 7 || p === 8;

/** CSS class of player p's stones: black and white as before, p3…p8 for the rest. */
export const stoneClass = (p: number): string =>
  p === 1 ? 'black' : p === 2 ? 'white' : `color p${p}${isLightStone(p) ? ' light' : ''}`;
