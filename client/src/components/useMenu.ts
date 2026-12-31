// The menus that open under a button of the main menu.
import { useCallback, useRef, useState } from 'react';
import { useDismissal } from './useDismissal.ts';

/**
 * A menu that opens under its button. It closes when a press or the keyboard focus lands outside it,
 * or with Escape, which brings the focus back to the button.
 */
export function useMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  const close = useCallback((returnsFocus: boolean) => {
    setIsOpen(false);
    if (returnsFocus) trigger.current?.focus();
  }, []);
  const toggle = () => setIsOpen(!isOpen);
  useDismissal({ isOpen, isInside: (part) => !!root.current?.contains(part), close });

  return { isOpen, root, trigger, close, toggle };
}
