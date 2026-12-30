// The state of the analysis page: the position, how it is edited, and what the panel beside it shows.
import { useEffect, useMemo, useState } from 'react';
import { findWinner, isFull } from '@gomoku/shared/rules';
import { USUAL_THINK_MS } from '../ai-worker/client.ts';
import type { ImportedBoard } from '../components/PictureResult.tsx';
import { useAdvice } from '../components/useAdvice.ts';
import type { Advised } from './BoardTools.tsx';
import { edited, played } from './position.ts';
import type { Brush, Position } from './position.ts';
import { useLatestResult } from './useLatestResult.ts';
import { usePosition } from './usePosition.ts';

/** How many moves the game tree shows at first below each position. */
const USUAL_WIDTH = 4;

export type Tab = 'advisor' | 'tree' | 'photo';

/** The engine's advice, for one color or for whoever has the turn. */
function useAdvisor({ board, turn }: Position, active: boolean) {
  const [advised, setAdvised] = useState<Advised>(turn);
  const [timeMs, setTimeMs] = useState<number>(USUAL_THINK_MS);
  const [showsHeat, setShowsHeat] = useState(true);
  const advice = useAdvice({ board, turn }, { active, timeMs });
  const latest = useLatestResult(advice);
  const isAdvised = advised === 0 || turn === advised;
  return { advised, setAdvised, isAdvised, timeMs, setTimeMs, showsHeat, setShowsHeat, advice, latest };
}

/** How wide the game tree is, and the line in it that the visitor follows. */
function useTreeChoice({ board, turn }: Position) {
  const [width, setWidth] = useState(USUAL_WIDTH);
  const [path, setPath] = useState<number[]>([]);
  useEffect(() => setPath([]), [board, turn, width]);
  return { width, setWidth, path, setPath };
}

export function useAnalysis(initial: () => Position) {
  const editor = usePosition(initial);
  const { position, commit } = editor;
  const [brush, setBrush] = useState<Brush>('auto');
  const [tab, setTab] = useState<Tab>('advisor');
  const [dropped, setDropped] = useState<File>();
  const [preview, setPreview] = useState<number[] | null>(null);
  const won = useMemo(() => findWinner(position.board), [position.board]);
  const isOver = !!won || isFull(position.board);
  const advisor = useAdvisor(position, !isOver && tab === 'advisor');
  const tree = useTreeChoice(position);

  function tap(cell: number) {
    const next = (brush === 'auto' && played(position, cell)) || edited(position, cell, brush);
    if (next) commit(next);
    // nothing to take away, but the point has been looked at
    else if (position.suspects.includes(cell)) editor.markChecked(cell);
  }

  function importBoard({ board, toMove, suspects }: ImportedBoard) {
    commit({ board, turn: toMove, last: null, suspects });
    setTab('advisor');
    advisor.setAdvised(toMove);
    setBrush(1);
  }

  function takeDropped(file: File | undefined) {
    if (!file?.type.startsWith('image/')) return;
    setTab('photo');
    setDropped(file);
  }

  return {
    ...editor,
    won,
    isOver,
    brush,
    setBrush,
    tab,
    setTab,
    advisor,
    tree,
    tap,
    play: (cell: number) => commit(played(position, cell)),
    photo: { dropped, takeDropped, preview, setPreview, importBoard },
  };
}

export type Analysis = ReturnType<typeof useAnalysis>;
