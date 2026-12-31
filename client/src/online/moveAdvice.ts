// What the server is told about the advice a player had on screen when making a move.
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { AdviceInfo, RoomView } from '@gomoku/shared/room';
import { playerAfter } from '@gomoku/shared/rules';
import type { Advice } from '../components/useAdvice.ts';

/** What is known of the moves of a game after an answer of the server. */
type Position = Pick<RoomView | MultiRoomView, 'game' | 'moves' | 'you'> & { by?: readonly number[] };
/** The advice on screen, and the thinking time it was given. */
type VisibleAdvice = Pick<Advice, 'result' | 'complete'> & { timeMs: number };

/** Count advisor interactions between this player's moves, shared by both room modes. */
export class MoveAdviceLog {
  private changes = 0;
  private stops = 0;
  private game: number | undefined;
  /** the move on its way to the server, and the counts it was sent with */
  private sent: { index: number; changes: number; stops: number } | null = null;

  /** The player has chosen another thinking time. */
  changeTime(): void {
    this.changes++;
  }

  /** The player has stopped the engine. */
  stop(): void {
    this.stops++;
  }

  /** A poll can confirm a move even if its HTTP reply was lost. Keep counts on a rejected move. */
  observe({ game, moves, you, by }: Position): void {
    if (game !== this.game) {
      this.game = game;
      this.changes = 0;
      this.stops = 0;
      this.sent = null;
    }
    const sent = this.sent;
    if (!sent || moves.length === sent.index) return;
    // Two-player colors alternate. In larger rooms a turn can be skipped.
    const owner = by ? by[sent.index] : playerAfter(sent.index);
    if (moves.length > sent.index && owner === you) {
      // A player can still use the advisor while the request is in flight.
      this.changes -= sent.changes;
      this.stops -= sent.stops;
    }
    this.sent = null;
  }

  /** What to send with the move that will have this place in the list of moves. `advice` is null if it is off. */
  forMove(index: number, cell: number, advice: VisibleAdvice | null): AdviceInfo {
    this.sent = { index, changes: this.changes, stops: this.stops };
    const result = advice?.result;
    const rank = result?.moves.findIndex((move) => move.cell === cell) ?? -1;
    return {
      on: advice !== null,
      timeMs: advice?.timeMs ?? null,
      rank: rank >= 0 ? rank + 1 : null,
      shown: advice ? (result?.moves.length ?? 0) : null,
      depth: result?.depth ?? null,
      best: result && result.best >= 0 ? result.best : null,
      score: result?.moves.length ? result.score : null,
      changes: advice ? this.changes : null,
      stops: advice ? this.stops : null,
      done: advice?.complete ?? null,
    };
  }
}
