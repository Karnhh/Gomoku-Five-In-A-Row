// What the visitor chose for the scenery of the home page, shared by everything that shows it.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { reducedMotion } from '../reducedMotion.ts';
import { isRecord } from '../guards.ts';
import { choices, type Preferences } from './calendar.ts';

/** Where the browser keeps them. */
const STORAGE_KEY = 'gomoku-scenery';
const DEFAULTS: Preferences = { choice: 'auto', festivals: true, motion: true };

/** What the browser has kept, whatever that is. Null if it keeps nothing, or nothing that can be read. */
function savedValue(): unknown {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null');
  } catch {
    return null;
  }
}

/** The choices of the last visit. What is missing, or makes no sense, is as at the first one. */
function read(): Preferences {
  const value = savedValue();
  const saved = isRecord(value) ? value : {};
  return {
    choice: choices.find((choice) => choice === saved.choice) ?? DEFAULTS.choice,
    festivals: saved.festivals !== false,
    motion: saved.motion !== false,
  };
}

/** The choices as they are now, and who wants to hear of a change. */
let current = read();
const listeners = new Set<() => void>();

/** For useSyncExternalStore: adds a listener, and returns a function that takes it away again. */
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** The choices, for a part of the page that shows them. */
export const useScenery = (): Preferences => useSyncExternalStore(subscribe, () => current);

/** Changes some of the choices, on the page and for the next visit. */
export function changeScenery(patch: Partial<Preferences>): void {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* Keep preferences in memory when storage is disabled. */
  }
  listeners.forEach((listener) => listener());
}

/** The same for the setting of the device. */
function subscribeToMotion(listener: () => void) {
  reducedMotion.addEventListener('change', listener);
  return () => reducedMotion.removeEventListener('change', listener);
}

/** Does the device ask for less movement? */
export const useReducedMotion = (): boolean => useSyncExternalStore(subscribeToMotion, () => reducedMotion.matches);

/** Today, which becomes tomorrow at midnight, or when the visitor comes back after it. */
export function useLocalDay(): Date {
  const [today, setToday] = useState(() => new Date());
  useEffect(() => {
    let timer: number;
    function refresh() {
      clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      setToday((old) => (old.toDateString() === now.toDateString() ? old : now));
      const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
      timer = window.setTimeout(refresh, midnight.getTime() - now.getTime());
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}
