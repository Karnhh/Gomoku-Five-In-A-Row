// The line icons of the board reader diagram.
import type { ReactNode } from 'react';
import type { IconName } from './boardReaderDiagram.ts';

/** The lines of every icon, in a box of 24 × 24. */
const ICONS: Record<IconName, ReactNode> = {
  picture: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <circle cx="9" cy="10" r="1.6" />
      <path d="m4 18 5-5 3 3 3-3 5 5" />
    </>
  ),
  shrink: <path d="M4 14h6v6M20 10h-6V4M10 14l-6 6M14 10l6-6" />,
  send: <path d="M12 4v15M6.5 13.5 12 19l5.5-5.5" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  braces: (
    <path d="M9 4H8a2 2 0 0 0-2 2v3.5A2.5 2.5 0 0 1 3.5 12 2.5 2.5 0 0 1 6 14.5V18a2 2 0 0 0 2 2h1M15 4h1a2 2 0 0 1 2 2v3.5a2.5 2.5 0 0 0 2.5 2.5 2.5 2.5 0 0 0-2.5 2.5V18a2 2 0 0 1-2 2h-1" />
  ),
  grid: (
    <>
      <path d="M7 5h10l4 14H3L7 5Z" />
      <path d="M5 12h14M10.3 5 9 19M13.7 5 15 19" />
    </>
  ),
  target: (
    <>
      <path d="M3 8h18M3 16h18M8 3v18M16 3v18" opacity="0.4" />
      <circle cx="16" cy="16" r="3.2" />
    </>
  ),
  scale: (
    <>
      <path d="M12 4v16M8 20h8M5 7h14" />
      <path d="m5 7-3 6a3 3 0 0 0 6 0L5 7ZM19 7l-3 6a3 3 0 0 0 6 0l-3-6Z" />
    </>
  ),
  loop: (
    <>
      <path d="M20 12a8 8 0 1 1-2.34-5.66" />
      <path d="M20 4v5h-5" />
    </>
  ),
  person: (
    <>
      <circle cx="12" cy="8" r="3.6" />
      <path d="M5 20a7 7 0 0 1 14 0" />
    </>
  ),
  tree: (
    <>
      <circle cx="12" cy="5" r="2" />
      <circle cx="5.5" cy="18" r="2" />
      <circle cx="12" cy="18" r="2" />
      <circle cx="18.5" cy="18" r="2" />
      <path d="M12 7v9M11 8.7 6.5 16M13 8.7l4.5 7.3" />
    </>
  ),
  star: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m12 7.8 1.3 2.7 2.9.4-2.1 2 .5 2.9-2.6-1.4-2.6 1.4.5-2.9-2.1-2 2.9-.4L12 7.8Z" />
    </>
  ),
  crop: (
    <>
      <path d="M6 2v14a2 2 0 0 0 2 2h14" />
      <path d="M2 6h14a2 2 0 0 1 2 2v14" />
    </>
  ),
  browser: (
    <>
      <rect x="3" y="4" width="18" height="16" rx="2.5" />
      <path d="M3 9h18M6.5 6.5h.01M9 6.5h.01" />
    </>
  ),
  server: (
    <>
      <rect x="4" y="3.5" width="16" height="7" rx="2" />
      <rect x="4" y="13.5" width="16" height="7" rx="2" />
      <path d="M8 7h.01M8 17h.01" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="15" r="4" />
      <path d="m11 12 9-9M17 6l2 2M15 8l2 2" />
    </>
  ),
};

/** One of the line icons above, at the size of its container. */
export function ArchIcon({ name }: { name: IconName }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {ICONS[name]}
    </svg>
  );
}
