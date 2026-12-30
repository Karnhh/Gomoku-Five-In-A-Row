// What the page calls the seasons and the festivals.
import { useLang } from '../i18n/index.tsx';
import type { Festival } from './calendar.ts';

/** The names in the language of the page. */
export function useSceneLabels() {
  const { t } = useLang();
  const festivalNames: Record<Festival, string> = {
    'new-year': t('appearance.newYear'),
    'chinese-new-year': t('appearance.chineseNewYear'),
    valentine: t('appearance.valentinesDay'),
    songkran: t('appearance.songkran'),
    tanabata: t('appearance.tanabata'),
    halloween: t('appearance.halloween'),
    'loy-krathong': t('appearance.loyKrathong'),
    christmas: t('appearance.christmas'),
  };
  const names = {
    auto: t('appearance.auto'),
    spring: t('appearance.spring'),
    summer: t('appearance.summer'),
    autumn: t('appearance.autumn'),
    winter: t('appearance.winter'),
    minimal: t('appearance.minimal'),
  };
  return { names, festivalNames };
}
