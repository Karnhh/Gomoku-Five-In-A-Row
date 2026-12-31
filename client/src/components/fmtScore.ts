// How the scores of the engine are written.
import { WIN_THRESHOLD } from '@gomoku/ai/game-playing';
import type { Translate } from '../i18n/index.tsx';

/** From here on a score is given in thousands. */
const LONG_SCORE = 10_000;
const THOUSAND = 1000;

/** A score as shown on the page; forced results read as a win or a loss in the page's language when `t` is given. */
export function fmtScore(score: number, t?: Translate): string {
  if (score >= WIN_THRESHOLD) return t ? t('analyze.win') : 'WIN';
  if (score <= -WIN_THRESHOLD) return t ? t('analyze.loss') : 'LOSS';
  if (score === 0) return '0';
  const size = Math.abs(score);
  const digits = size >= LONG_SCORE ? `${Math.round(size / THOUSAND)}k` : String(size);
  return (score > 0 ? '+' : '−') + digits;
}
