import type { ReactNode } from 'react';

/** A cell with a style of its own: digits of one width, a number with words around it, or a bar. */
interface StyledCell {
  look: 'mono' | 'num' | 'bar-cell';
  content: ReactNode;
}
export type Cell = ReactNode | StyledCell;

export const mono = (content: ReactNode): StyledCell => ({ look: 'mono', content });
export const num = (content: ReactNode): StyledCell => ({ look: 'num', content });

export const isStyled = (cell: Cell): cell is StyledCell => typeof cell === 'object' && cell !== null && 'look' in cell;
export const contentOf = (cell: Cell): ReactNode => (isStyled(cell) ? cell.content : cell);
