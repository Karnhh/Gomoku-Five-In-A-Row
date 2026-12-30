// The room that the page leaves for the drawings in the corner.
import { type RefObject, useLayoutEffect } from 'react';

/**
 * Art in the bottom-left corner of the landing must stay below the welcome text and buttons, whose
 * height changes with the window, the language and the fonts. Measures the room between the bottom
 * of the welcome column and the bottom of the landing and hands it to CSS as --corner-room
 * (see scenery.css).
 */
export function useCornerRoom(landing: RefObject<HTMLElement | null>, welcome: RefObject<HTMLElement | null>) {
  useLayoutEffect(() => {
    const main = landing.current;
    const text = welcome.current;
    if (!main || !text) return;
    const measure = () => {
      const room = main.getBoundingClientRect().bottom - text.getBoundingClientRect().bottom;
      main.style.setProperty('--corner-room', `${Math.max(0, Math.floor(room))}px`);
    };
    // Fires once on observe, then whenever the window or the welcome text changes size.
    const observer = new ResizeObserver(measure);
    observer.observe(main);
    observer.observe(text);
    return () => observer.disconnect();
  }, [landing, welcome]);
}
