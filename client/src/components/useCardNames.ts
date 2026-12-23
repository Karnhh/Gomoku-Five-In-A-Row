// Decide whether the player cards beside or above a board have room for their texts.
import { useCallback, useRef } from 'react';

/** A card this wide, in px, has room for a stone, but for a name only in the shortest languages. */
const NARROW = 80;

/**
 * Attach this ref to the list of player cards. While a name does not fit its card, in whatever
 * language and on whatever screen, or a card has hardly room for any, the list carries data-tight
 * (game-layout.css): the cards of three to eight players then show their numbers on the stones
 * instead, and the cards of two put the clock under the name. While only a word under a name does
 * not fit, it carries data-small, which makes those words smaller. Pass everything the texts depend
 * on as `key`.
 */
export function useCardNames(key: string) {
  const stop = useRef<(() => void) | null>(null);
  return useCallback(
    (list: HTMLElement | null) => {
      stop.current?.();
      stop.current = null;
      if (!list) return;
      const cards = [...list.querySelectorAll<HTMLElement>('.player')];
      const names = [...list.querySelectorAll<HTMLElement>('.player-info b')];
      const notes = [...list.querySelectorAll<HTMLElement>('.player-info .muted')];
      const text = document.createRange();
      const cut = (line: HTMLElement) => {
        text.selectNodeContents(line);
        // scrollWidth rounds away the half pixel that already brings the "…"
        return text.getBoundingClientRect().width > line.getBoundingClientRect().width + 0.05;
      };
      // The room for which the texts turned out too long. Both marks resize the names themselves, so
      // without this Safari 18 measures again, still sees the smaller names and flips back, forever.
      let shortOf = '';
      const room = () => `${list.clientWidth}x${window.innerHeight}`;
      const measure = () => {
        delete list.dataset.tight;
        delete list.dataset.small;
        const crowded = cards.some((card) => card.offsetWidth < NARROW);
        const mark = crowded || names.some(cut) ? 'tight' : notes.some(cut) ? 'small' : null;
        // the narrowest lists have rules of their own (game-layout.css)
        const { clientWidth } = list;
        if (mark) list.dataset[mark] = clientWidth <= 234 ? '230' : clientWidth <= 304 ? '300' : '';
        shortOf = mark ? room() : '';
      };
      let frame = 0;
      const later = () => {
        cancelAnimationFrame(frame);
        frame = requestAnimationFrame(measure);
      };
      const watch = new ResizeObserver(() => {
        if (shortOf !== room()) later();
      });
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
