// The steps of the board reader diagram, played one after the other.
import { useEffect, useState } from 'react';
import type { RefObject } from 'react';
import { PLAY } from './boardReaderDiagram.ts';

/** The last step. */
const LAST = PLAY.length - 1;
/** Before the first step: long enough for the diagram to be drawn without the ring. */
const START_MS = 30;
/** For a step that sets no time of its own. */
const STEP_MS = 1300;

/** The play-through of the diagram: -1 is before its first step. */
export function usePlayThrough(figure: RefObject<HTMLElement | null>) {
  const [step, setStep] = useState(-1);
  const [isPlaying, setIsPlaying] = useState(false);

  // the timer is the only thing that draws the diagram again during play
  useEffect(() => {
    if (!isPlaying) return;
    if (step >= LAST) {
      setIsPlaying(false);
      return;
    }
    const wait = step < 0 ? START_MS : (PLAY[step].ms ?? STEP_MS);
    const timer = window.setTimeout(() => setStep((now) => Math.min(now + 1, LAST)), wait);
    return () => window.clearTimeout(timer);
  }, [isPlaying, step]);

  // stop when the diagram leaves the screen
  useEffect(() => {
    if (!isPlaying || !figure.current || typeof IntersectionObserver === 'undefined') return;
    const watch = new IntersectionObserver(([{ isIntersecting }]) => {
      if (!isIntersecting) setIsPlaying(false);
    });
    watch.observe(figure.current);
    return () => watch.disconnect();
  }, [figure, isPlaying]);

  const isOver = step >= LAST;
  return {
    step,
    isPlaying,
    isOver,
    pause: () => setIsPlaying(false),
    toggle() {
      if (isOver) setStep(-1);
      setIsPlaying(isOver || !isPlaying);
    },
    next() {
      setIsPlaying(false);
      setStep(Math.min(step + 1, LAST));
    },
    reset() {
      setIsPlaying(false);
      setStep(-1);
    },
  };
}
