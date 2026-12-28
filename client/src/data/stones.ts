// Stone colors for up to 8 players. 1 and 2 stay black and white, so a 3–8 player
// game reads like the two-player one with more colors added.

import { BLACK, WHITE } from '@gomoku/shared/rules';
import { cx } from '../cx.ts';
import type { MessageKey } from '../i18n/index.tsx';

/** Players 1 to n. */
export const everyPlayer = (players: number): number[] => Array.from({ length: players }, (_, i) => i + 1);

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

/** White, orange and cyan. */
const LIGHT_STONES = [WHITE, 7, 8];

/** Light stones get dark marks and numbers on them; the others get white ones. */
export const isLightStone = (p: number): boolean => LIGHT_STONES.includes(p);

/** CSS class of player p's stones: black and white as before, p3…p8 for the rest. */
export function stoneClass(p: number): string {
  if (p === BLACK) return 'black';
  if (p === WHITE) return 'white';
  return cx('color', `p${p}`, isLightStone(p) && 'light');
}
