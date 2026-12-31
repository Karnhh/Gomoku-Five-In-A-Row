// A row of choices whose highlight can be moved by hand.
import { useCallback, useRef } from 'react';
import type { HTMLAttributes } from 'react';
import { cx } from '../cx.ts';
import { HighlightSlide } from './highlightSlide.ts';

interface Props extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'nav';
}

/**
 * Keep native buttons and links. Press and hold, or slide sideways, to pick up the highlight:
 * it then follows the finger, pen or mouse with no delay and settles on the nearest choice,
 * which is chosen when the pointer lets go.
 */
export function SlidingChoices({ as: Tag = 'div', className, children, ...props }: Props) {
  const slide = useRef<HighlightSlide | null>(null);
  const attach = useCallback((group: HTMLElement | null) => {
    if (!group) return;
    slide.current = new HighlightSlide(group);
    const stop = slide.current.watch();
    return () => {
      stop();
      slide.current = null;
    };
  }, []);

  return (
    <Tag
      {...props}
      className={cx('seg sliding-choices', className)}
      ref={attach}
      onDragStart={(event) => event.preventDefault()}
      onPointerDown={(event) => {
        if (event.isPrimary && event.button === 0) slide.current?.press(event);
      }}
      onPointerMove={(event) => slide.current?.move(event)}
      onPointerUp={(event) => slide.current?.release(event)}
      onPointerCancel={(event) => slide.current?.cancel(event)}
      onLostPointerCapture={(event) => {
        // Touch starts captured by the option itself. The slide moves capture to the group.
        if (event.target === event.currentTarget) slide.current?.cancel(event);
      }}
      onPointerLeave={() => slide.current?.leave()}
      onContextMenu={(event) => {
        // a held press is a slide, not a request for the link or text menu
        if (slide.current?.isSliding) event.preventDefault();
      }}
      onClickCapture={(event) => {
        if (!slide.current?.skips(event)) return;
        event.preventDefault();
        event.stopPropagation();
      }}
    >
      {children}
    </Tag>
  );
}
