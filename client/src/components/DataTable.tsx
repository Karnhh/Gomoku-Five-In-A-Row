// The tables of the learning pages.
import type { ReactNode } from 'react';
import { cx } from '../cx.ts';
import { contentOf, isStyled } from './tableCells.ts';
import type { Cell } from './tableCells.ts';

interface Props {
  className?: string;
  /** the titles of the columns; one can be empty */
  head: readonly ReactNode[];
  rows: readonly (readonly Cell[])[];
  /** the first cell of each row names it */
  hasRowNames?: boolean;
  /** the last row adds up the others */
  hasTotal?: boolean;
}

/** A table of the learning pages. Its rows and cells never change place, so their position is their key. */
export const DataTable = ({ className, head, rows, hasRowNames = false, hasTotal = false }: Props) => (
  <table className={cx('data-table', className)}>
    <thead>
      <tr>
        {head.map((title, i) => (
          <th key={i}>{title}</th>
        ))}
      </tr>
    </thead>
    <tbody>
      {rows.map((cells, i) => (
        <tr key={i} className={hasTotal && i === rows.length - 1 ? 'total' : undefined}>
          {cells.map((cell, j) => (
            <td key={j} className={isStyled(cell) ? cell.look : undefined}>
              {hasRowNames && j === 0 ? <b>{contentOf(cell)}</b> : contentOf(cell)}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  </table>
);
