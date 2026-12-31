// Picks the most promising points without sorting all of them.

/** The `width` best of the points it is offered, the best first. Points must come in the order of the board. */
export class BestCells {
  /** the best points so far */
  readonly cells: number[] = [];
  /** the score of each of them */
  private readonly scores: number[] = [];
  private readonly width: number;

  constructor(width: number) {
    this.width = width;
  }

  /** Takes a point in if it is among the best. Of two equal ones the earlier point of the board goes first. */
  offer(cell: number, score: number): void {
    const { cells, scores, width } = this;
    let at = cells.length;
    if (at >= width) {
      if (width < 1 || score <= scores[width - 1]) return;
      at = width - 1;
    }
    for (; at > 0 && scores[at - 1] < score; at--) {
      cells[at] = cells[at - 1];
      scores[at] = scores[at - 1];
    }
    cells[at] = cell;
    scores[at] = score;
  }
}
