// The controls around the analysis board: whom to advise, what a tap does, whose turn it is, and what to do with
// the whole board.
import type { MouseEvent, ReactNode } from 'react';
import { boardToRows } from '@gomoku/ai/neuro-symbolic';
import { EMPTY, PLAYERS, SIZE, other } from '@gomoku/shared/rules';
import type { Player } from '@gomoku/shared/rules';
import { SlidingChoices } from '../components/SlidingChoices.tsx';
import { StoneChip } from '../components/StoneChip.tsx';
import { Icon } from '../components/Studio.tsx';
import { useColorName } from '../components/useColorName.ts';
import { useCopy } from '../components/useCopy.ts';
import { useLang } from '../i18n/index.tsx';
import { emptyPosition, samplePosition } from './position.ts';
import type { Brush, Position } from './position.ts';

/** Whom to advise; 0 = both sides: every position gets a suggestion for whoever is to move. */
export type Advised = Player | 0;

/** A row of choices with its name. */
function ToolField({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="field-inline">
      <span className="field-label">{label}</span>
      <SlidingChoices className="small" role="group" aria-label={label}>
        {children}
      </SlidingChoices>
    </div>
  );
}

interface TopProps {
  advised: Advised;
  onAdvise: (side: Advised) => void;
  brush: Brush;
  onBrush: (brush: Brush) => void;
}

/** Whom to advise, and what a tap on the board does. */
export function TopTools({ advised, onAdvise, brush, onBrush }: TopProps) {
  const { t } = useLang();
  const colorName = useColorName();
  return (
    <div className="board-tools top">
      <ToolField label={t('common.adviceFor')}>
        {PLAYERS.map((side) => (
          <button key={side} aria-pressed={advised === side} onClick={() => onAdvise(side)}>
            <StoneChip player={side} small /> {colorName(side)}
          </button>
        ))}
        <button aria-pressed={advised === 0} onClick={() => onAdvise(0)}>
          {t('analyze.bothSides')}
        </button>
      </ToolField>
      <ToolField label={t('common.setUp')}>
        <button aria-pressed={brush === 'auto'} onClick={() => onBrush('auto')}>
          {t('analyze.alternate')}
        </button>
        {PLAYERS.map((color) => (
          <button
            key={color}
            aria-pressed={brush === color}
            onClick={() => onBrush(color)}
            aria-label={colorName(color)}
          >
            <StoneChip player={color} small />
          </button>
        ))}
        <button aria-pressed={brush === EMPTY} onClick={() => onBrush(EMPTY)}>
          {t('analyze.erase')}
        </button>
      </ToolField>
    </div>
  );
}

interface TurnProps {
  position: Position;
  isOver: boolean;
  canUndo: boolean;
  onChange: (next: Position) => void;
  onUndo: () => void;
}

/** Whose turn it is, and the buttons that change it or go back. */
export function TurnRow({ position, isOver, canUndo, onChange, onUndo }: TurnProps) {
  const { t } = useLang();
  const colorName = useColorName();
  const { turn } = position;
  return (
    <div className="turn-row">
      <span className="turn-chip">
        <StoneChip player={turn} small />
        {t('common.colorToMove', { color: colorName(turn) })}
      </span>
      <span className="turn-actions">
        <button className="btn" onClick={() => onChange({ ...position, turn: other(turn) })} disabled={isOver}>
          {t('common.swapTurn')}
        </button>
        <button className="btn" onClick={onUndo} disabled={!canUndo}>
          <Icon name="undo" />
          {t('analyze.undo')}
        </button>
      </span>
    </div>
  );
}

/** A tap on the text selects all of it (not the focus: Safari would undo that). A part selected by hand stays. */
function selectAll({ currentTarget: field }: MouseEvent<HTMLTextAreaElement>) {
  if (field.selectionStart === field.selectionEnd) field.select();
}

/** Clear the board, load the example, or copy the stones as text. */
export function WholeBoardTools({ board, onChange }: { board: number[]; onChange: (next: Position) => void }) {
  const { t } = useLang();
  const { copy, isCopied, isBlocked } = useCopy();
  const text = `${boardToRows(board).join('\n')}\n`;
  return (
    <div className="board-tools bottom">
      <details>
        <summary>{t('analyze.boardTools')}</summary>
        <div className="edit-actions">
          <button
            className="btn"
            onClick={() => onChange(emptyPosition())}
            disabled={board.every((stone) => stone === EMPTY)}
          >
            {t('analyze.clearBoard')}
          </button>
          <button className="btn" onClick={() => onChange(samplePosition())}>
            {t('common.sample')}
          </button>
          <button className="btn" onClick={() => void copy(text)} title={t('analyze.copyBoardAs15Lines')}>
            {isCopied ? t('common.copied') : t('analyze.copyAsText')}
          </button>
        </div>
        {isBlocked && (
          // the browser does not let the page copy: the visitor does it, and a tap selects all of it
          <label className="copy-by-hand small">
            {t('analyze.copyBoardAs15Lines')}
            <textarea className="mono" readOnly rows={SIZE} value={text} onClick={selectAll} />
          </label>
        )}
      </details>
    </div>
  );
}
