// The menus that open under a button of the main menu.
import { useCallback, useEffect, useRef, useState } from 'react';

/**
 * A menu that opens under its button. It closes when a press or the keyboard focus lands outside it,
 * or with Escape, which brings the focus back to the button.
 */
export function useMenu() {
  const [isOpen, setIsOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isOpen) return;
    function outside({ target }: Event) {
      if (target instanceof Node && !root.current?.contains(target)) setIsOpen(false);
    }
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [isOpen]);

  const close = useCallback((returnsFocus: boolean) => {
    setIsOpen(false);
    if (returnsFocus) trigger.current?.focus();
  }, []);
  const toggle = () => setIsOpen(!isOpen);

  return { isOpen, root, trigger, close, toggle };
}
