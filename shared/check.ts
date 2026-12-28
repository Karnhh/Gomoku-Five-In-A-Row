/** True for a whole number within bounds (both included), whatever a request or a saved game may hold. */
export const isWholeBetween = (value: unknown, lowest: number, highest: number): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= lowest && value <= highest;
