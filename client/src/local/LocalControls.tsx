// What the pages of both kinds of local game show under the board.
import { HintBox } from '../components/HintBox.tsx';
import type { Advice } from '../components/useAdvice.ts';
import { useLang } from '../i18n/index.tsx';
import type { LocalGame, LocalGameState } from './useLocalGame.ts';
import type { MoveSettings } from './useSettings.ts';

interface HintProps {
  settings: MoveSettings;
  change: (some: Partial<MoveSettings>) => void;
  advice: Advice;
  active: boolean;
  note: string;
}

/** The advice panel, with the choices kept in the settings of the game. */
export function LocalHints({ settings, change, ...shown }: HintProps) {
  return (
    <HintBox
      on={settings.hint}
      onToggle={(hint) => change({ hint })}
      timeMs={settings.hintMs}
      onTime={(hintMs) => change({ hintMs })}
      {...shown}
    />
  );
}

interface ExitProps {
  local: Pick<LocalGameState<LocalGame>, 'requestExit' | 'close'>;
  onStart: () => void;
  isWide?: boolean;
}

/** The ways out of a game. Both ask first while it is not over. */
export function ExitButtons({ local: { requestExit, close }, onStart, isWide = false }: ExitProps) {
  const { t } = useLang();
  return (
    <>
      <button className="btn primary" onClick={() => requestExit(onStart)}>
        {t('common.newGame')}
      </button>
      <button className={isWide ? 'btn wide' : 'btn'} onClick={() => requestExit(close)}>
        {t('common.settings')}
      </button>
    </>
  );
}
