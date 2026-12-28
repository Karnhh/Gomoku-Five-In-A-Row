import { useLayoutEffect, useState } from 'react';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { AdviceInfo, RoomView } from '@gomoku/shared/room';
import type { Board } from '@gomoku/shared/rules';
import { useAdvice } from '../components/useAdvice.ts';
import { usePlacing } from '../components/usePlacing.ts';
import { useLang } from '../i18n/index.tsx';
import { MoveAdviceLog } from './moveAdvice.ts';

interface Options {
  room: RoomView | MultiRoomView | null;
  board: Board;
  canAdvise: boolean;
  busy: boolean;
  play?: (cell: number, info: AdviceInfo) => Promise<boolean>;
}

/** Both online boards use the same confirmation gesture and private, on-device advice. */
export function useRoomMoves({ room, board, canAdvise, busy, play }: Options) {
  const { t } = useLang();
  const [confirm, setConfirm] = useState(true);
  const [on, setOn] = useState(false);
  const [timeMs, setTimeMs] = useState(1000);
  const [log] = useState(() => new MoveAdviceLog());
  const multi = room && 'players' in room ? room : null;
  const turn = room?.turn || 1;
  const active = on && canAdvise;
  const advice = useAdvice({ board, turn, players: multi?.players, out: multi?.out }, { active, timeMs });

  const moves = room?.moves;
  useLayoutEffect(() => {
    if (room) log.observe(room);
  }, [log, room]);

  // Snapshots retain the moves array when only presence or clocks change.
  const { onPlay, pending, unmark } = usePlacing({
    moves,
    turn,
    confirm,
    place:
      play && moves
        ? (point) => {
            // Marking a point sends nothing, so it also works while another request is on its way.
            if (busy) return false;
            const visible = on ? { timeMs, result: advice.result, complete: advice.complete } : null;
            void play(point, log.forMove(moves.length, point, visible));
          }
        : null,
  });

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
      idleText: room?.status === 'waiting' ? t('common.adviceStartsWhenGameDoes') : t('common.adviceAppearsOnYourTurn'),
    },
  };
}
