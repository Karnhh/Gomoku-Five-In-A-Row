/** What a visitor does to go somewhere else. */
const MOVES = ['wheel', 'touchstart', 'pointerdown', 'keydown'] as const;
/** Frames in a row without a change until the part rests; and how long to wait for that, in ms. */
const REST = 6;
const LIMIT = 3000;

/**
 * Bring a part of the page to the top and keep it there until the page has settled. The sections of a
 * long page are laid out only once they come near the screen (content-visibility in learn.css). Those
 * above the part then get their real height, and Safari does not hold the place meanwhile.
 * Returns a function that gives up, as any move of the visitor does.
 */
export function scrollToPart(id: string): () => void {
  const until = performance.now() + LIMIT;
  let still = 0;
  let frame = 0;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const move of MOVES) window.removeEventListener(move, stop);
  };
  const look = () => {
    const part = document.getElementById(id);
    if (part) {
      const from = window.scrollY;
      part.scrollIntoView({ behavior: 'instant' });
      still = Math.abs(window.scrollY - from) < 1 ? still + 1 : 0;
    }
    if (still >= REST || performance.now() > until) stop();
    else frame = requestAnimationFrame(look);
  };
  for (const move of MOVES) window.addEventListener(move, stop, { passive: true });
  frame = requestAnimationFrame(look);
  return stop;
}
