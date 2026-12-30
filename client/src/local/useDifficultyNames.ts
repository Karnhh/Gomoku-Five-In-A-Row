// What the bots are called.
import { useLang } from '../i18n/index.tsx';
import type { BotDifficulty } from './botDifficulty.ts';

/** The names in the language of the page. */
export function useDifficultyNames(): Record<BotDifficulty, string> {
  const { t } = useLang();
  return {
    veryEasy: t('play.veryEasy'),
    easy: t('play.easy'),
    medium: t('play.medium'),
    hard: t('play.hard'),
    veryHard: t('play.veryHard'),
  };
}
