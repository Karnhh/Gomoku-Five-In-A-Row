/** The value itself between two bounds, otherwise the bound it lies beyond. The lower one wins if they cross. */
export const within = (value: number, lowest: number, highest: number): number =>
  Math.max(lowest, Math.min(value, highest));
