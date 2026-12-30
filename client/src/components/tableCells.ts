// What the cells of a DataTable can hold.
import type { ReactNode } from 'react';

/** A cell with a style of its own: digits of one width, a number with words around it, or a bar. */
interface StyledCell {
  look: 'mono' | 'num' | 'bar-cell';
  content: ReactNode;
}
/** What a cell holds, with or without a style of its own. */
export type Cell = ReactNode | StyledCell;

/** Digits of one width. */
export const mono = (content: ReactNode): StyledCell => ({ look: 'mono', content });
/** A number with words around it. */
export const num = (content: ReactNode): StyledCell => ({ look: 'num', content });

/** Does the cell have a style of its own? */
export const isStyled = (cell: Cell): cell is StyledCell => typeof cell === 'object' && cell !== null && 'look' in cell;
/** What the cell shows, without its style. */
export const contentOf = (cell: Cell): ReactNode => (isStyled(cell) ? cell.content : cell);
