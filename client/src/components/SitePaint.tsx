// The glaze of the stones, used by every drawing of a stone on the page.
import { everyPlayer } from '../data/stones.ts';
import { MAX_PLAYERS } from '@gomoku/shared/multi';

/** Black and white have a glaze of their own. */
const OTHER_COLORS = everyPlayer(MAX_PLAYERS).slice(2);

/** Gradients that the drawings refer to by their ids. It shows nothing itself. */
export const SitePaint = () => (
  <svg className="paint" width="0" height="0" aria-hidden="true">
    <defs>
      <radialGradient id="obsidian" cx="32%" cy="24%" r="75%">
        <stop stopColor="#555655" />
        <stop offset=".57" stopColor="#242525" />
        <stop offset="1" stopColor="#101111" />
      </radialGradient>
      <radialGradient id="shell" cx="32%" cy="22%" r="80%">
        <stop stopColor="white" />
        <stop offset=".64" stopColor="#faf8f1" />
        <stop offset="1" stopColor="#d3cabb" />
      </radialGradient>
      {/* the 3–8 player colors get the same lit-from-the-top-left glaze; each stop's color
          comes from the player's color variable in CSS (.glaze), so the themes still apply */}
      {OTHER_COLORS.map((player) => (
        <radialGradient key={player} id={`glaze-p${player}`} className={`glaze p${player}`} cx="32%" cy="24%" r="78%">
          <stop className="hi" />
          <stop className="mid" offset=".55" />
          <stop className="lo" offset="1" />
        </radialGradient>
      ))}
    </defs>
  </svg>
);
