// Check boxes for the settings of a game.
import { Check } from '../components/Check.tsx';
import { useLang } from '../i18n/index.tsx';
import type { MoveSettings } from './useSettings.ts';

interface Props {
  settings: MoveSettings;
  change: (some: Partial<MoveSettings>) => void;
}

/** The settings that every game on this device has. */
export function MoveChecks({ settings: { hint, confirm }, change }: Props) {
  const { t } = useLang();
  return (
    <>
      <Check checked={hint} onChange={(on) => change({ hint: on })}>
        {t('common.showNextMoveAdviceCan')}
      </Check>
      <Check checked={confirm} onChange={(on) => change({ confirm: on })}>
        {t('common.tapTwiceToConfirmMove')}
      </Check>
    </>
  );
}
