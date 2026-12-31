// The settings of a game that are chosen from a few values.
import { useId } from 'react';
import type { ReactNode } from 'react';
import { CLOCK_MINUTES } from '@gomoku/shared/room';
import { useLang } from '../i18n/index.tsx';
import { SlidingChoices } from './SlidingChoices.tsx';

interface Props<T> {
  label: string;
  options: readonly (readonly [value: T, name: string])[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
  /** a note under the choices */
  children?: ReactNode;
}

/** One setting of a game: its name and a row of choices, one of them taken. */
export function ChoiceField<T extends string | number>(field: Props<T>) {
  const { label, options, value, onChange, className, children } = field;
  const id = useId();
  return (
    <div className="field">
      <span className="field-label" id={id}>
        {label}
      </span>
      <SlidingChoices className={className} role="group" aria-labelledby={id}>
        {options.map(([option, name]) => (
          <button key={option} type="button" aria-pressed={value === option} onClick={() => onChange(option)}>
            {name}
          </button>
        ))}
      </SlidingChoices>
      {children}
    </div>
  );
}

interface MinutesProps {
  minutes: number;
  onChange: (minutes: number) => void;
  children?: ReactNode;
}

/** How long each player may think in the whole game; 0 = no clock. */
export function MinutesField({ minutes, onChange, children }: MinutesProps) {
  const { t } = useLang();
  return (
    <ChoiceField
      label={t('common.totalThinkingTimePerPlayer')}
      options={CLOCK_MINUTES.map((time) => [
        time,
        time === 0 ? t('common.noClock') : t('common.min', { minutes: time }),
      ])}
      value={minutes}
      onChange={onChange}
    >
      {children}
    </ChoiceField>
  );
}
