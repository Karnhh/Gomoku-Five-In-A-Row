// What the visitor chose for the scenery of the home page, shared by everything that shows it.
import { useEffect, useState, useSyncExternalStore } from 'react';
import { reducedMotion } from '../reducedMotion.ts';
import { choices, type Preferences } from './calendar.ts';

const STORAGE_KEY = 'gomoku-scenery';
const DEFAULTS: Preferences = { choice: 'auto', festivals: true, motion: true };

function read(): Preferences {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return {
      choice: choices.find((c) => c === saved.choice) ?? DEFAULTS.choice,
      festivals: saved.festivals !== false,
      motion: saved.motion !== false,
    };
  } catch {
    return DEFAULTS;
  }
}

let current = read();
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

export const useScenery = (): Preferences => useSyncExternalStore(subscribe, () => current);

export function changeScenery(patch: Partial<Preferences>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    /* Keep preferences in memory when storage is disabled. */
  }
  listeners.forEach((listener) => listener());
}

function subscribeToMotion(listener: () => void) {
  reducedMotion.addEventListener('change', listener);
  return () => reducedMotion.removeEventListener('change', listener);
}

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
