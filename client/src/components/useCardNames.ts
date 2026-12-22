// Decide whether the player cards beside or above a board have room for their names.
import { useCallback, useRef } from 'react';

/**
 * Attach this ref to the list of player cards. While a name does not fit its card, in whatever
 * language and on whatever screen, the list carries data-tight (studio.css): the cards of three
 * to eight players then show their numbers on the stones instead, and the cards of two put the
 * clock under the name. Pass everything the names depend on as `key`.
 */
export function useCardNames(key: string) {
  const stop = useRef<(() => void) | null>(null);
  return useCallback(
    (list: HTMLElement | null) => {
      stop.current?.();
      stop.current = null;
      if (!list) return;
      const names = [...list.querySelectorAll<HTMLElement>('.player-info b')];
      const text = document.createRange();
      const cut = (name: HTMLElement) => {
        text.selectNodeContents(name);
        // scrollWidth rounds away the half pixel that already brings the "…"
        return text.getBoundingClientRect().width > name.getBoundingClientRect().width + 0.05;
      };
      const measure = () => {
        delete list.dataset.tight;
        if (names.some(cut)) list.dataset.tight = '';
      };
      let frame = 0;
      const later = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
      };
      const watch = new ResizeObserver(later);
      for (const el of [list, ...names]) watch.observe(el);
      // A language's own font may arrive after its words.
      document.fonts.addEventListener('loadingdone', later);
      measure();
      stop.current = () => {
        cancelAnimationFrame(frame);
        watch.disconnect();
        document.fonts.removeEventListener('loadingdone', later);
      };
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key measures again
    [key],
  );
}
