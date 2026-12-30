// The check boxes of the site.
import type { ReactNode } from 'react';
import { cx } from '../cx.ts';

interface Props {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
  children: ReactNode;
}

/** A checkbox with its text. */
export function Check({ checked, onChange, disabled, className, children }: Props) {
  return (
    <label className={cx('check', className)}>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      <span>{children}</span>
    </label>
  );
}
