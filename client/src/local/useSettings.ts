// The settings of the games on this device.
import { useCallback, useState } from 'react';
import { USUAL_THINK_MS } from '../ai-worker/client.ts';

/** What both kinds of game on this device can be set to, before a game and during it. */
export interface MoveSettings {
  /** tap twice to place a stone */
  confirm: boolean;
  /** show the engine's suggestion for the side to move */
  hint: boolean;
  /** the advisor's thinking time in ms */
  hintMs: number;
}

/** What is set at first. */
export const MOVE_SETTINGS: MoveSettings = { confirm: true, hint: false, hintMs: USUAL_THINK_MS };

/** The settings, and a function that changes some of them. */
export function useSettings<T extends object>(initial: T): [settings: T, change: (some: Partial<T>) => void] {
  const [settings, setSettings] = useState(initial);
  const change = useCallback((some: Partial<T>) => setSettings((all) => ({ ...all, ...some })), []);
  return [settings, change];
}
