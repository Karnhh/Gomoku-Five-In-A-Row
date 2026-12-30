// Links that leave the site.
import type { ReactNode } from 'react';

/** A link to another site, which opens beside this one and is not told where the visitor comes from. */
export const ExternalLink = ({ to, children }: { to: string; children: ReactNode }) => (
  <a href={to} target="_blank" rel="noreferrer">
    {children}
  </a>
);
