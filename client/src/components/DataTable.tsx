import type { ReactNode } from 'react';

/** A cell with a style of its own: digits of one width, or a number with words around it. */
interface StyledCell {
  look: 'mono' | 'num';
  content: ReactNode;
}
type Cell = ReactNode | StyledCell;

export const mono = (content: ReactNode): StyledCell => ({ look: 'mono', content });
export const num = (content: ReactNode): StyledCell => ({ look: 'num', content });

const isStyled = (cell: Cell): cell is StyledCell => typeof cell === 'object' && cell !== null && 'look' in cell;

interface Props {
  /** the titles of the columns; one can be empty */
  head: readonly ReactNode[];
  rows: readonly (readonly Cell[])[];
  /** the first cell of each row names it */
  hasRowNames?: boolean;
}

/** A table of the learning pages. Its texts never change place, so their position is their key. */
export const DataTable = ({ head, rows, hasRowNames = false }: Props) => (
  <table className="data-table">
    <thead>
      <tr>
        {head.map((title, i) => (
          <th key={i}>{title}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map(([name, ...cells], i) => (
        <tr key={i}>
          <td>{hasRowNames ? <b>{contentOf(name)}</b> : contentOf(name)}</td>
          {cells.map((cell, j) => (
            <td key={j} className={isStyled(cell) ? cell.look : undefined}>
              {contentOf(cell)}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);

const contentOf = (cell: Cell): ReactNode => (isStyled(cell) ? cell.content : cell);
