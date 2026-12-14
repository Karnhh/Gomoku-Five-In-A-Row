export type Theme = 'system' | 'light' | 'dark';
const key = 'gomoku-theme';

export function initialTheme(): Theme {
  try {
    const value = localStorage.getItem(key);
    if (value === 'dark' || value === 'light') return value;
  } catch {
    // Storage can be disabled. The current tab still supports switching.
  }
  return 'system';
}

export const darkScreen = window.matchMedia('(prefers-color-scheme: dark)');

let currentTransition: ViewTransition | undefined;

export function applyTheme(theme: Theme, trigger?: HTMLElement | null) {
  const dark = theme === 'system' ? darkScreen.matches : theme === 'dark';
  const next = dark ? 'dark' : 'light';
  const root = document.documentElement;
  const previous = currentTransition;
  previous?.skipTransition();
  currentTransition = undefined;

  const paint = () => {
    root.dataset.theme = next;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#161617' : '#f8f5ed');
  };

  // The first paint and changes that keep the same palette need no animation.
  if (!trigger || root.dataset.theme === next || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    paint();
    return;
  }
  if (!document.startViewTransition) {
    paint();
    return;
  }

  // Center a feathered reveal on the theme button, including on narrow screens.
  const rect = trigger.getBoundingClientRect();
  const x = rect.left + rect.width / 2;
  const y = rect.top + rect.height / 2;
  const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  root.style.setProperty('--reveal-x', x + 'px');
  root.style.setProperty('--reveal-y', y + 'px');
  root.style.setProperty('--reveal-size', Math.ceil(radius * 3) + 'px');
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
    root.style.removeProperty('--reveal-size');
  });
}

export function rememberTheme(theme: Theme) {
  try {
    localStorage.setItem(key, theme);
  } catch {
    // Keep the in-memory preference.
  }
}
