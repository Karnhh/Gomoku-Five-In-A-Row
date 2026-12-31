// Decide whether the player cards beside or above a board have room for their texts.
import { useCallback } from 'react';
import { whenFontsArrive } from './textFonts.ts';

/** A card this wide, in px, has room for a stone, but for a name only in the shortest languages. */
const NARROW = 80;

/** A text this much wider than its line is cut. (scrollWidth rounds away the half pixel that already brings the "…".) */
const HARDLY_PX = 0.05;
/** The narrowest lists have rules of their own (game-layout.css), by their width in px. */
const NARROW_LISTS = [
  { upTo: 234, mark: '230' },
  { upTo: 304, mark: '300' },
];

/** Whether the names and the words under them fit into the cards of a list. */
class CardTexts {
  private readonly list: HTMLElement;
  private readonly cards: HTMLElement[];
  readonly names: HTMLElement[];
  private readonly notes: HTMLElement[];
  private readonly range = document.createRange();
  /**
   * The room for which the texts turned out too long. Both marks resize the names themselves, so
   * without this Safari 18 measures again, still sees the smaller names and flips back, forever.
   */
  private shortOf = '';

  constructor(list: HTMLElement) {
    const all = (selector: string) => [...list.querySelectorAll<HTMLElement>(selector)];
    this.list = list;
    this.cards = all('.player');
    this.names = all('.player-info b');
    this.notes = all('.player-info .muted');
  }

  get all(): HTMLElement[] {
    return [...this.names, ...this.notes];
  }

  private get room(): string {
    return `${this.list.clientWidth}x${window.innerHeight}`;
  }

  /** There is another room than the one that was too small. */
  get isWorthMeasuring(): boolean {
    return this.shortOf !== this.room;
  }

  readonly measure = (): void => {
    const { dataset, clientWidth } = this.list;
    delete dataset.tight;
    delete dataset.small;
    const lacking = this.lacking();
    if (lacking) dataset[lacking] = NARROW_LISTS.find(({ upTo }) => clientWidth <= upTo)?.mark ?? '';
    this.shortOf = lacking ? this.room : '';
  };

  /** What does not fit: a name, or only a word under one. */
  private lacking(): 'tight' | 'small' | null {
    if (this.cards.some((card) => card.offsetWidth < NARROW) || this.names.some(this.isCut)) return 'tight';
    return this.notes.some(this.isCut) ? 'small' : null;
  }

  private readonly isCut = (line: HTMLElement): boolean => {
    this.range.selectNodeContents(line);
    return this.range.getBoundingClientRect().width > line.getBoundingClientRect().width + HARDLY_PX;
  };
}

/** Measures now and whenever the room or the fonts change. */
function keepMeasuring(list: HTMLElement): () => void {
  const texts = new CardTexts(list);
  let frame = 0;
  const later = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(texts.measure);
  };
  const watch = new ResizeObserver(() => {
    if (texts.isWorthMeasuring) later();
  });
  for (const element of [list, ...texts.names]) watch.observe(element);
  texts.measure();
  const stopWaiting = whenFontsArrive(texts.all, later);
  return () => {
    cancelAnimationFrame(frame);
    watch.disconnect();
    stopWaiting();
  };
}

/**
 * Attach this ref to the list of player cards. While a name does not fit its card, in whatever
 * language and on whatever screen, or a card has hardly room for any, the list carries data-tight
 * (game-layout.css): the cards of three to eight players then show their numbers on the stones
 * instead, and the cards of two put the clock under the name. While only a word under a name does
 * not fit, it carries data-small, which makes those words smaller. Pass everything the texts depend
 * on as `key`.
 */
export function useCardNames(key: string) {
  return useCallback(
    (list: HTMLElement | null) => (list ? keepMeasuring(list) : undefined),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- a new key measures again
    [key],
  );
}
