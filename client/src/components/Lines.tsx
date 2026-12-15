// Text set in lines chosen by hand. Each line is kept whole, and the type shrinks with the space
// it has (from the size the stylesheet gives the element down to `min`), so widening or narrowing
// the window never moves a line break. Only when even `min` is too big for the wide set does the narrow set take over,
// and its breaks were chosen by hand too.
//
// The width of each line is measured once per text and font (on a canvas, so it costs no layout),
// and the size itself is pure CSS (container query units), so resizing does no work in JavaScript
// beyond one ResizeObserver check of which set fits.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType } from 'react';

/** Width of the widest line, in em of the element's own font. */
function widestEm(el: HTMLElement, lines: readonly string[]): number {
  const style = getComputedStyle(el);
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return 0;
  ctx.font = `${style.fontStyle} ${style.fontWeight} 100px ${style.fontFamily}`;
  const spacing = parseFloat(style.letterSpacing) / parseFloat(style.fontSize) || 0;
  return Math.max(...lines.map((l) => ctx.measureText(l).width / 100 + spacing * l.length));
}

export function Lines({
  wide,
  narrow = wide,
  as: Tag = 'p',
  className = '',
  min = 14,
}: {
  /** the lines when there is room */
  wide: readonly string[];
  /** shorter lines for narrow spaces (defaults to the wide ones) */
  narrow?: readonly string[];
  as?: ElementType;
  className?: string;
  /** smallest font size in px; the largest is the element's own font size */
  min?: number;
}) {
  const ref = useRef<HTMLElement>(null);
  const [em, setEm] = useState<{ wide: number; narrow: number } | null>(null);
  const [useNarrow, setUseNarrow] = useState(false);
  const key = wide.join('\n') + '\n\n' + narrow.join('\n');

  // measure the lines (again once the web fonts are in, if they were not yet)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const measure = () => live && setEm({ wide: widestEm(el, wide), narrow: widestEm(el, narrow) });
    measure();
    if (document.fonts.status !== 'loaded') void document.fonts.ready.then(measure);
    return () => {
      live = false;
    };
    // the text itself is the dependency
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // the wide set is used while it fits at `min` px or more
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !em) return;
    const check = () => setUseNarrow(el.clientWidth < em.wide * min);
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [em, min]);

  const lines = useNarrow ? narrow : wide;
  const k = (useNarrow ? em?.narrow : em?.wide) || 0;
  const style = (k ? { '--lines-k': k, '--lines-min': `${min}px` } : {}) as CSSProperties;
  return (
    <Tag ref={ref} className={`lines ${k ? 'fitted' : ''} ${className}`} style={style}>
      {lines.map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </Tag>
  );
}
