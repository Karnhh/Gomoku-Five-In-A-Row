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

export function applyTheme(theme: Theme) {
  const dark = theme === 'system' ? darkScreen.matches : theme === 'dark';
  document.documentElement.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', dark ? '#161617' : '#f8f5ed');
}

export function saveTheme(theme: Theme) {
  applyTheme(theme);
  try {
    localStorage.setItem(key, theme);
  } catch {
    // Keep the in-memory preference.
  }
}
