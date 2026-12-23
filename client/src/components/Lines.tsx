// Keep hand-picked line breaks while CSS scales the type to the available width.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType } from 'react';

const fontOf = (style: CSSStyleDeclaration) =>
  `${style.fontStyle} ${style.fontWeight} ${style.fontSize} ${style.fontFamily}`;

/**
 * Width of the widest line, in em of the element's own font. Measured at the size it is shown in: Apple's
 * system font sets small letters wider apart than large ones.
 */
function widestEm(el: HTMLElement, lines: readonly string[]): number {
  const style = getComputedStyle(el);
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return 0;
  ctx.font = fontOf(style);
  const size = parseFloat(style.fontSize);
  const spacing = parseFloat(style.letterSpacing) || 0;
  return Math.max(...lines.map((l) => ctx.measureText(l).width + spacing * l.length)) / size;
}

/** Switch to the shorter lines when the wide set no longer fits at the minimum font size. */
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

  // Measure again once the fonts of these very lines are in, if they were not yet. (In Safari
  // `document.fonts.ready` can come too early for that.)
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    let live = true;
    const measure = () => {
      if (!live) return;
      const wideEm = widestEm(el, wide);
      setEm({ wide: wideEm, narrow: narrow === wide ? wideEm : widestEm(el, narrow) });
    };
    measure();
    const font = fontOf(getComputedStyle(el));
    const text = [...wide, ...narrow].join('');
    if (!document.fonts.check(font, text)) document.fonts.load(font, text).then(measure, () => undefined);
    return () => {
      live = false;
    };
  }, [wide, narrow]);

  // the wide set is used while it fits at `min` px or more
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !em) return;
    const check = () => {
      el.style.setProperty('--lines-room', `${el.clientWidth}px`);
      setUseNarrow(el.clientWidth < em.wide * min);
    };
    check();
    const ro = new ResizeObserver(check);
    ro.observe(el);
    return () => ro.disconnect();
  }, [em, min]);

  const lines = useNarrow ? narrow : wide;
  const widthEm = useNarrow ? em?.narrow : em?.wide;
  const style = (widthEm ? { '--lines-k': widthEm, '--lines-min': `${min}px` } : {}) as CSSProperties;
  return (
    <Tag ref={ref} className={`lines ${widthEm ? 'fitted' : ''} ${className}`} style={style}>
      {lines.map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </Tag>
  );
}
