// Resolve the saved theme and apply it to the page and browser chrome.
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

let currentTransition: ViewTransition | undefined;

/** Apply the palette, optionally animating from the button that triggered the change. */
export function applyTheme(theme: Theme, trigger?: HTMLElement | null) {
  const dark = theme === 'system' ? darkScreen.matches : theme === 'dark';
  const next = dark ? 'dark' : 'light';
  const root = document.documentElement;
  currentTransition?.skipTransition();
  currentTransition = undefined;

  const paint = () => {
    root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#161617' : '#f8f5ed');
  };

  if (
    !trigger ||
    root.dataset.theme === next ||
    !document.startViewTransition ||
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  ) {
    paint();
    return;
  }

  // Center the circular reveal on the theme button, including on narrow screens.
  const rect = trigger.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--reveal-x', x + 'px');
  root.style.setProperty('--reveal-y', y + 'px');
  root.style.setProperty('--reveal-r', Math.ceil(radius) + 'px');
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
    root.style.removeProperty('--reveal-x');
    root.style.removeProperty('--reveal-y');
    root.style.removeProperty('--reveal-r');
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
