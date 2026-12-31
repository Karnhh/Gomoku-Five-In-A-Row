// How something that has opened over the page is closed again without its button.
import { useEffect, useEffectEvent } from 'react';

interface Dismissal {
  isOpen: boolean;
  /** Does this part of the page belong to what is open? */
  isInside: (part: Element) => boolean;
  /** `byKey` is true for Escape, after which the focus should be where it was before. */
  close: (byKey: boolean) => void;
  /**
   * What counts as a press outside. "pointerup" leaves open what a finger only scrolls past: the browser takes such a
   * press back.
   */
  press?: 'pointerdown' | 'pointerup';
}

/** Closes something when a press or the keyboard focus lands outside of it, or with Escape. */
export function useDismissal({ isOpen, isInside, close, press = 'pointerdown' }: Dismissal): void {
  const onOutside = useEffectEvent(({ target }: Event) => {
    if (target instanceof Element && !isInside(target)) close(false);
  });
  // Heard everywhere: a click leaves the focus outside of a menu in Safari. While a word is being composed,
  // as in Japanese, the key belongs to the word.
  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    if (event.key === 'Escape' && !event.isComposing) close(true);
  });

  useEffect(() => {
    if (!isOpen) return;
    const outside = (event: Event) => onOutside(event);
    const keyDown = (event: KeyboardEvent) => onKeyDown(event);
    document.addEventListener('keydown', keyDown);
    document.addEventListener(press, outside);
    document.addEventListener('focusin', outside);
    return () => {
      document.removeEventListener('keydown', keyDown);
      document.removeEventListener(press, outside);
      document.removeEventListener('focusin', outside);
    };
  }, [isOpen, press]);
}
