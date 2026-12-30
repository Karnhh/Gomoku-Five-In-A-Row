import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { AdviceInfo, RoomView } from '@gomoku/shared/room';
import type { Advice } from '../components/useAdvice.ts';

type Position = Pick<RoomView | MultiRoomView, 'game' | 'moves' | 'you'> & { by?: readonly number[] };
type VisibleAdvice = Pick<Advice, 'result' | 'complete'> & { timeMs: number };

/** Count advisor interactions between this player's moves, shared by both room modes. */
export class MoveAdviceLog {
  private changes = 0;
  private stops = 0;
  private game: number | undefined;
  private sent: { index: number; changes: number; stops: number } | null = null;

  changeTime() {
    this.changes++;
  }

  stop() {
    this.stops++;
  }

  /** A poll can confirm a move even if its HTTP reply was lost. Keep counts on a rejected move. */
  observe({ game, moves, you, by }: Position) {
    if (game !== this.game) {
      this.game = game;
      this.changes = 0;
      this.stops = 0;
      this.sent = null;
    }
    const sent = this.sent;
    if (!sent || moves.length === sent.index) return;
    // Two-player colors alternate. In larger rooms a turn can be skipped.
    const owner = by ? by[sent.index] : (sent.index % 2) + 1;
    if (moves.length > sent.index && owner === you) {
      // A player can still use the advisor while the request is in flight.
      this.changes -= sent.changes;
      this.stops -= sent.stops;
    }
    this.sent = null;
  }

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
