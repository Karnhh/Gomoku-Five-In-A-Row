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

  const close = useCallback((returnsFocus: boolean) => {
    setIsOpen(false);
    if (returnsFocus) trigger.current?.focus();
  }, []);
  const toggle = () => setIsOpen(!isOpen);

  useEffect(() => {
    if (!isOpen) return;
    function outside({ target }: Event) {
      if (target instanceof Node && !root.current?.contains(target)) setIsOpen(false);
    }
    // Heard everywhere: a click leaves the focus outside of the menu in Safari. While a word is being composed,
    // as in Japanese, the key belongs to the word.
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape' && !event.isComposing) close(true);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('focusin', outside);
    };
  }, [isOpen, close]);

  return { isOpen, root, trigger, close, toggle };
}
