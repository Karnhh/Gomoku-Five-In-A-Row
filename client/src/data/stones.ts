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

/** The name of the color of a player's stones (1–8). */
export const stoneName = (player: number): MessageKey => STONE_NAMES[player - 1];

/** The players with white, orange and cyan stones. */
const LIGHT_STONES = [WHITE, 7, 8];

/** Light stones get dark marks and numbers on them; the others get white ones. */
export const isLightStone = (player: number): boolean => LIGHT_STONES.includes(player);

/** CSS class of a player's stones: black and white as before, p3…p8 for the rest. */
export function stoneClass(player: number): string {
  if (player === BLACK) return 'black';
  if (player === WHITE) return 'white';
  return cx('color', `p${player}`, isLightStone(player) && 'light');
}
