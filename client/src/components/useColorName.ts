// The names of the colors.
import { useCallback } from 'react';
import { stoneName } from '../data/stones.ts';
import { useLang } from '../i18n/index.tsx';

/** What the page calls the color of a player's stones. */
export function useColorName(): (player: number) => string {
  const { t } = useLang();
  return useCallback((player) => t(stoneName(player)), [t]);
}
