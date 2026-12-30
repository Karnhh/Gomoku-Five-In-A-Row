// Theme controls in the main menu.
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { useLang } from '../i18n/index.tsx';
import { choices, festivalOnShow, seasonFor } from '../scenery/calendar.ts';
import { useSceneLabels } from '../scenery/labels.ts';
import { changeScenery, useLocalDay, useReducedMotion, useScenery } from '../scenery/preferences.ts';
import { applyTheme, darkScreen, initialTheme, rememberTheme } from '../theme.ts';
import type { Theme } from '../theme.ts';
import { SlidingChoices } from './SlidingChoices.tsx';
import { useMenu } from './useMenu.ts';

const THEMES = ['system', 'light', 'dark'] as const;

function useThemeNames(): Record<Theme, string> {
  const { t } = useLang();
  return { system: t('appearance.system'), light: t('appearance.light'), dark: t('appearance.dark') };
}

/** Saves explicit choices and follows system changes only while the system option is selected. */
export default function ThemePicker() {
  const { t } = useLang();
  const [theme, setTheme] = useState(initialTheme);
  const { isOpen, root, trigger, close, toggle } = useMenu();
  const names = useThemeNames();
  const title = t('appearance.theme');
  useEffect(() => {
    const update = () => applyTheme(theme, trigger.current);
    update();
    if (theme !== 'system') return;
    darkScreen.addEventListener('change', update);
    return () => darkScreen.removeEventListener('change', update);
  }, [theme, trigger]);

  function choose(choice: Theme) {
    setTheme(choice);
    rememberTheme(choice);
  }

  return (
    <div
      className="theme-picker"
      ref={root}
      onKeyDown={(event) => {
        if (event.key === 'Escape') close(true);
      }}
    >
      <button
        className="theme-trigger"
        ref={trigger}
        aria-label={title + t('common.separator') + names[theme]}
        aria-expanded={isOpen}
        title={title}
        onClick={toggle}
      >
        <SunAndMoon />
      </button>
      {isOpen && (
        <div className="theme-choices" role="group" aria-label={title}>
          <div className="theme-head">
            <strong>{t('appearance.appearance')}</strong>
            <button className="theme-close" aria-label={t('appearance.close')} onClick={() => close(true)}>
              ×
            </button>
          </div>
          <SlidingChoices role="group" aria-label={title}>
            {THEMES.map((choice) => (
              <button key={choice} aria-pressed={theme === choice} onClick={() => choose(choice)}>
                {names[choice]}
              </button>
            ))}
          </SlidingChoices>
          <SceneryChoices />
        </div>
      )}
    </div>
  );
}

const SunAndMoon = () => (
  <svg
    width="22"
    height="22"
    viewBox="0 0 24 24"
    aria-hidden="true"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.7"
    strokeLinecap="round"
  >
    <circle cx="12" cy="12" r="6" />
    <path fill="currentColor" stroke="none" d="M12 6a6 6 0 0 1 0 12Z" />
    <path d="M12 1v2m0 18v2M1 12h2m18 0h2M4.2 4.2l1.4 1.4m12.8 12.8 1.4 1.4M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4" />
  </svg>
);

/** What the home page shows around the board. */
function SceneryChoices() {
  const { t } = useLang();
  const prefs = useScenery();
  const today = useLocalDay();
  const isReduced = useReducedMotion();
  const { names, festivalNames } = useSceneLabels();
  const isMinimal = prefs.choice === 'minimal';
  const festival = festivalOnShow(today, prefs);
  return (
    <>
      <strong>{t('appearance.scenery')}</strong>
      <div className="scene-grid" role="group" aria-label={t('appearance.scenery')}>
        {choices.map((choice) => (
          <button key={choice} aria-pressed={prefs.choice === choice} onClick={() => changeScenery({ choice })}>
            <span
              aria-hidden="true"
              className="scene-sample"
              data-sample={choice === 'auto' ? seasonFor(today) : choice}
            />
            {names[choice]}
          </button>
        ))}
      </div>
      <Switch
        disabled={isMinimal}
        checked={!isMinimal && prefs.festivals}
        onChange={(on) => changeScenery({ festivals: on })}
      >
        <span>
          {t('appearance.festivalScenes')}
          {festival && <small className="festival-name">{festivalNames[festival]}</small>}
        </span>
      </Switch>
      <Switch
        disabled={isMinimal || isReduced}
        checked={!isMinimal && !isReduced && prefs.motion}
        onChange={(on) => changeScenery({ motion: on })}
      >
        {t('appearance.animations')}
      </Switch>
      {isReduced && <small>{t('appearance.reduceMotionIsEnabledOn')}</small>}
    </>
  );
}

interface SwitchProps {
  checked: boolean;
  disabled: boolean;
  onChange: (on: boolean) => void;
  children: ReactNode;
}

const Switch = ({ children, onChange, ...state }: SwitchProps) => (
  <label>
    {children}
    <input type="checkbox" role="switch" {...state} onChange={(event) => onChange(event.target.checked)} />
  </label>
);
