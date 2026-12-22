import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { MultiRoomView } from '@gomoku/shared/multiroom';
import type { AdviceInfo, RoomView } from '@gomoku/shared/room';
import type { Board } from '@gomoku/shared/rules';
import { useAdvice } from '../components/useAdvice.ts';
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
  const [cell, setCell] = useState<number | null>(null);
  const [on, setOn] = useState(false);
  const [timeMs, setTimeMs] = useState(1000);
  const [log] = useState(() => new MoveAdviceLog());
  const multi = room && 'players' in room ? room : null;
  const turn = room?.turn || 1;
  const active = on && canAdvise;
  const advice = useAdvice(board, turn, active, timeMs, multi?.players, multi?.out);

  const moves = room?.moves;
  const game = room?.game;
  useLayoutEffect(() => {
    if (room) log.observe(room);
  }, [log, room]);

  // Snapshots retain the moves array when only presence or clocks change.
  useLayoutEffect(() => setCell(null), [game, moves, turn]);
  const pending = useMemo(() => (cell === null ? null : { cell, color: turn }), [cell, turn]);

  // Keep the memoized board independent of clock ticks and advice progress.
  const tap = useRef<(point: number) => void>(() => {});
  useLayoutEffect(() => {
    tap.current = (point) => {
      if (!play || !moves) return;
      // Marking a point sends nothing, so it also works while another request is on its way.
      if (confirm && point !== cell) {
        setCell(point);
        return;
      }
      if (busy) return;
      setCell(null);
      const visible = on ? { timeMs, result: advice.result, complete: advice.complete } : null;
      void play(point, log.forMove(moves.length, point, visible));
    };
  });
  const onPlay = useCallback((point: number) => tap.current(point), []);

  return {
    onPlay: play ? onPlay : undefined,
    pending: play ? pending : null,
    confirmation: {
      checked: confirm,
      onChange(checked: boolean) {
        setConfirm(checked);
        setCell(null);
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
