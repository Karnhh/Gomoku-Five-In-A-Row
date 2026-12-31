import { useState } from 'react';
import type { SearchResult } from '@gomoku/ai/game-playing';
import type { Advice } from '../components/useAdvice.ts';

/** What to show of a search, also while the next one has found nothing yet. */
export interface LatestResult {
  result: SearchResult | null;
  /** it belongs to the position before this one */
  isStale: boolean;
}

/** The previous answer stays during a new search, dimmed, to keep the panel's height stable. */
export function useLatestResult({ result, thinking }: Advice): LatestResult {
  const [previous, setPrevious] = useState<SearchResult | null>(null);
  if (result && result !== previous) setPrevious(result);
  if (result) return { result, isStale: false };
  return thinking && previous ? { result: previous, isStale: true } : { result: null, isStale: false };
}
