import { createContext, use } from 'react';
import type { ArchId, ArchMark } from './boardReaderDiagram.ts';

/** What every box of the diagram has to know. */
export interface Diagram {
  /** the box the play-through is at */
  at: ArchId | null;
  marks: Partial<Record<ArchId, ArchMark>>;
  picked: ArchId | null;
  /** hovered, or else picked */
  highlighted: ArchId | null;
  onPick: (id: ArchId) => void;
  onHover: (id: ArchId | null) => void;
  /** remembers where the icon of a box is */
  icon: (id: ArchId) => (element: HTMLElement | null) => void;
}

export const DiagramContext = createContext<Diagram | null>(null);

export function useDiagram(): Diagram {
  const diagram = use(DiagramContext);
  if (!diagram) throw new Error('Outside of the diagram');
  return diagram;
}
