// Resolve the saved theme and apply it to the page and browser chrome.
import { reducedMotion } from './reducedMotion.ts';

/** Where the browser keeps the choice. */
const THEME_STORAGE_KEY = 'gomoku-theme';

/** The user's preference. The system option resolves to light or dark at runtime. */
export type Theme = 'system' | 'light' | 'dark';

/** Follow the system if storage is unavailable or contains no valid override. */
export function initialTheme(): Theme {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    if (value === 'dark' || value === 'light') return value;
  } catch {
    // Storage can be disabled. The current tab still supports switching.
  }
  return 'system';
}

/** System preference shared by the initial render and the theme picker. */
export const darkScreen = window.matchMedia('(prefers-color-scheme: dark)');

/** What the browser draws around the page, for a light and for a dark one. */
const CHROME_COLORS = { light: '#f8f5ed', dark: '#161617' };

/** What the device is set to. */
const systemTheme = () => (darkScreen.matches ? 'dark' : 'light');

/** The change of theme that is being shown. */
let currentTransition: ViewTransition | undefined;

/** Apply the palette, optionally animating from the button that triggered the change. */
export function applyTheme(theme: Theme, trigger?: HTMLElement | null) {
  const next = theme === 'system' ? systemTheme() : theme;
  const root = document.documentElement;
  currentTransition?.skipTransition();
  currentTransition = undefined;

  const paint = () => {
    root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', CHROME_COLORS[next]);
  };

  const canAnimate = 'startViewTransition' in document && !reducedMotion.matches;
  if (trigger && canAnimate && root.dataset.theme !== next) reveal(trigger, paint);
  else paint();
}

/** Uncovers the new palette in a circle around the theme button, wherever it is on the screen. */
function reveal(trigger: HTMLElement, paint: () => void) {
  const root = document.documentElement;
  const { left, top, width, height } = trigger.getBoundingClientRect();
  const x = left + width / 2;
  const y = top + height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const circle = { '--reveal-x': x, '--reveal-y': y, '--reveal-r': Math.ceil(radius) };
  for (const [name, value] of Object.entries(circle)) root.style.setProperty(name, `${value}px`);
  root.classList.add('theme-changing');
  const transition = document.startViewTransition(() => {
    // Skipped transitions still run their callback. Only use the last choice.
    if (currentTransition === transition) paint();
  });
  currentTransition = transition;
  void transition.finished.finally(() => {
    if (currentTransition && currentTransition !== transition) return;
    currentTransition = undefined;
    root.classList.remove('theme-changing');
    for (const name of Object.keys(circle)) root.style.removeProperty(name);
  });
}

/** Save the preference for future visits without changing the current palette. */
export function rememberTheme(theme: Theme) {
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Keep the in-memory preference.
  }
}
