// For the tests: the points of the board by their names.
import { parseLabel } from './rules.ts';

/** The cell of a point such as "H8". */
export function point(label: string): number {
  const cell = parseLabel(label);
  if (cell === null) throw new Error(`No point is called ${label}`);
  return cell;
}
