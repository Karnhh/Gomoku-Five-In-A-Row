import { readFileSync } from 'node:fs';

// Source-level tests run without Vite, so reading an entry alone would miss its imported rules.
export const siteStylesheets = ['styles.css', 'studio.css'].flatMap((entry) => {
  const css = readFileSync(new URL(`../${entry}`, import.meta.url), 'utf8');
  const imports = Array.from(css.matchAll(/^@import ['"]\.\/([^'"]+\.css)['"]/gm), (match) => match[1]);
  return [entry, ...imports];
});
