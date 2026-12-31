// Keep hand-picked line breaks while CSS scales the type to the available width.
import { useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties, ElementType, RefObject } from 'react';
import { cx } from '../cx.ts';
import { fontOf, whenFontsArrive } from './textFonts.ts';

/**
 * Width of the widest line, in em of the element's own font. Measured at the size it is shown in: Apple's
 * system font sets small letters wider apart than large ones.
 */
function widestEm(element: HTMLElement, lines: readonly string[]): number {
  const style = getComputedStyle(element);
  const canvas = document.createElement('canvas').getContext('2d');
  if (!canvas) return 0;
  canvas.font = fontOf(style);
  const size = parseFloat(style.fontSize);
  const spacing = parseFloat(style.letterSpacing) || 0;
  return Math.max(...lines.map((line) => canvas.measureText(line).width + spacing * line.length)) / size;
}

/** A text cut into the lines it is shown in. */
type Lines = readonly string[];

/** The smallest font size, in px, unless the text sets another. */
const SMALLEST_PX = 14;

interface Props {
  /** the lines when there is room */
  wide: Lines;
  /** shorter lines for narrow spaces (defaults to the wide ones) */
  narrow?: Lines;
  as?: ElementType;
  className?: string;
  /** smallest font size in px; the largest is the element's own font size */
  min?: number;
}

/** The widths of both sets of lines, in em. Null until they are measured. */
function useWidths(text: RefObject<HTMLElement | null>, wide: Lines, narrow: Lines) {
  const [widths, setWidths] = useState<{ wide: number; narrow: number } | null>(null);
  // Measure at once, with a spare font if need be, and again when the right one has arrived.
  useLayoutEffect(() => {
    const element = text.current;
    if (!element) return;
    const measure = () => {
      const now = { wide: widestEm(element, wide), narrow: widestEm(element, narrow) };
      setWidths((old) => (old?.wide === now.wide && old.narrow === now.narrow ? old : now));
    };
    measure();
    return whenFontsArrive([element], measure);
  }, [text, wide, narrow]);
  return widths;
}

/** Switch to the shorter lines when the wide set no longer fits at the minimum font size. */
export function Lines({ wide, narrow = wide, as: Tag = 'p', className, min = SMALLEST_PX }: Props) {
  const text = useRef<HTMLElement>(null);
  const widths = useWidths(text, wide, narrow);
  const [isNarrow, setIsNarrow] = useState(false);

  useLayoutEffect(() => {
    const element = text.current;
    if (!element || !widths) return;
    const check = () => {
      element.style.setProperty('--lines-room', `${element.clientWidth}px`);
      setIsNarrow(element.clientWidth < widths.wide * min);
    };
    check();
    const resize = new ResizeObserver(check);
    resize.observe(element);
    return () => resize.disconnect();
  }, [widths, min]);

  const width = widths?.[isNarrow ? 'narrow' : 'wide'];
  const style = (width ? { '--lines-k': width, '--lines-min': `${min}px` } : {}) as CSSProperties;
  return (
    <Tag ref={text} className={cx('lines', !!width && 'fitted', className)} style={style}>
      {(isNarrow ? narrow : wide).map((line, i) => (
        <span key={i}>{line}</span>
      ))}
    </Tag>
  );
}
