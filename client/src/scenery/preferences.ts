import { useEffect, useState, useSyncExternalStore } from 'react';
import { choices, type Preferences } from './calendar.ts';
const key = 'gomoku-scenery';
function read(): Preferences {
  const defaults: Preferences = { choice: 'auto', festivals: true, motion: true };
  try {
    const p = JSON.parse(localStorage.getItem(key) ?? '{}');
    return {
      choice: choices.find((c) => c === p.choice) ?? 'auto',
      festivals: p.festivals !== false,
      motion: p.motion !== false,
    };
  } catch {
    return defaults;
  }
}
let current = read();
const listeners = new Set<() => void>();
function subscribe(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
export function useScenery() {
  return useSyncExternalStore(subscribe, () => current);
}
export function changeScenery(patch: Partial<Preferences>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(key, JSON.stringify(current));
  } catch {
    /* Keep preferences in memory when storage is disabled. */
  }
  listeners.forEach((fn) => fn());
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
export function useReducedMotion() {
  return useSyncExternalStore(
    (fn) => {
      reduced.addEventListener('change', fn);
      return () => reduced.removeEventListener('change', fn);
    },
    () => reduced.matches,
  );
}

export function useLocalDay() {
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
