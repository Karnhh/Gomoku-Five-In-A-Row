// Buttons that copy a text.
import { useEffect, useState } from 'react';
import { SECOND_MS } from '@gomoku/shared/time';

/** How long a button says that something was copied. */
const COPIED_MS = 1.5 * SECOND_MS;

/** Copies a text, and tells for a moment that it did, or that the browser does not allow it. */
export function useCopy() {
  const [outcome, setOutcome] = useState<'copied' | 'blocked' | null>(null);

  useEffect(() => {
    if (outcome !== 'copied') return;
    const timer = setTimeout(() => setOutcome(null), COPIED_MS);
    return () => clearTimeout(timer);
  }, [outcome]);

  async function copy(text: string): Promise<void> {
    try {
      // a browser has no clipboard at all on a page without https, which fails here like a refusal
      await navigator.clipboard.writeText(text);
      setOutcome('copied');
    } catch {
      setOutcome('blocked');
    }
  }

  return { copy, isCopied: outcome === 'copied', isBlocked: outcome === 'blocked' };
}
