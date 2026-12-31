// Moves and advice in a room.
import { useLayoutEffect, useState } from 'react';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { AdviceInfo, RoomView } from '@gomoku/shared/room';
import { BLACK } from '@gomoku/shared/rules';
import type { Board } from '@gomoku/shared/rules';
import { USUAL_THINK_MS } from '../ai-worker/client.ts';
import { useAdvice } from '../components/useAdvice.ts';
import { usePlacing } from '../components/usePlacing.ts';
import { useLang } from '../i18n/index.tsx';
import { MoveAdviceLog } from './moveAdvice.ts';

interface Options {
  room: RoomView | MultiRoomView;
  board: Board;
  canAdvise: boolean;
  busy: boolean;
  /** sends a move; missing while the player cannot play */
  play?: (cell: number, info: AdviceInfo) => Promise<boolean>;
}

/** A game of two needs no list of its players. */
const TWO_PLAYERS = { players: undefined, out: undefined };

/** Both online boards use the same confirmation gesture and private, on-device advice. */
export function useRoomMoves({ room, board, canAdvise, busy, play }: Options) {
  const { t } = useLang();
  const [confirm, setConfirm] = useState(true);
  const [on, setOn] = useState(false);
  const [timeMs, setTimeMs] = useState<number>(USUAL_THINK_MS);
  const [log] = useState(() => new MoveAdviceLog());
  const { moves, status } = room;
  const turn = room.turn || BLACK; // nobody's turn before the game
  const active = on && canAdvise;
  const { players, out } = 'players' in room ? room : TWO_PLAYERS;
  const advice = useAdvice({ board, turn, players, out }, { active, timeMs });

  useLayoutEffect(() => log.observe(room), [log, room]);

  function send(cell: number) {
    const visible = on ? { timeMs, result: advice.result, complete: advice.complete } : null;
    void play?.(cell, log.forMove(moves.length, cell, visible));
  }

  // Snapshots retain the moves array when only presence or clocks change.
  const { onPlay, pending, unmark } = usePlacing({ moves, turn, confirm, place: play ? send : null, isBusy: busy });

  return {
    onPlay,
    pending,
    confirmation: {
      checked: confirm,
      onChange(checked: boolean) {
        setConfirm(checked);
        unmark();
      },
    },
    hints: {
      on,
      onToggle: setOn,
      timeMs,
      onTime(ms: number) {
        if (ms !== timeMs) log.changeTime();
        setTimeMs(ms);
      },
      onStop: () => log.stop(),
      advice,
      active,
      idleText: status === 'waiting' ? t('common.adviceStartsWhenGameDoes') : t('common.adviceAppearsOnYourTurn'),
    },
  };
}
