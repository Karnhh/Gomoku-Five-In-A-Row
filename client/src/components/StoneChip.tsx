// The small stones beside names and colors.
import { stoneClass } from '../data/stones.ts';
import { cx } from '../cx.ts';

interface Props {
  /** 1 black, 2 white, 3–8 the colors of a 3–8 player game */
  player: number;
  small?: boolean;
  /** lets a narrow card show the player's number on the stone (game-layout.css) */
  numbered?: boolean;
}

/** A small stone that stands for a color. The words beside it name the color. */
export const StoneChip = ({ player, small, numbered }: Props) => (
  <span className={cx('chip-stone', small && 'sm', stoneClass(player))} data-seat={numbered ? player : undefined} />
);
