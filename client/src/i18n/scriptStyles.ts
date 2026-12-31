// The rules for scripts that one entry of the menu, or a few, use and that no device has a good font for. The catalog
// says which font each has and how high its lines are; writeFontFaces.ts makes scriptStyles.css from it. Latin letters,
// digits and signs keep the site's font. What a script needs besides stands in open-fonts/one-script.css.
import { allLanguages, type Language } from './catalog.ts';

/** A language in a script of its own. */
interface Script {
  code: string;
  family: string;
  line: number;
}

const SCRIPTS: readonly Script[] = (allLanguages as readonly Language[]).flatMap(({ code, font }) =>
  font?.line ? [{ code, family: font.family, line: font.line }] : [],
);

/** A selector for all of these languages. */
const any = (scripts: readonly Script[]): string => `:is(${scripts.map(({ code }) => `[lang='${code}']`).join(', ')})`;

/** Signs above and below a heading need room of their own; the higher the lines of the text, the more. */
const HEADINGS = [
  { from: 2.3, line: 1.8 },
  { from: 1.9, line: 1.6 },
];

/** scriptStyles.css, before it is laid out. */
export function scriptStyles(): string {
  const own = SCRIPTS.map(({ code, family, line }) => `[lang='${code}'] { --script: '${family}'; --line: ${line}; }`);
  const shared = `${any(SCRIPTS)} {
    --font: 'IBM Plex Sans Thai', var(--script), system-ui, sans-serif;
    --mono: 'IBM Plex Mono', var(--script), ui-monospace, Menlo, Consolas, monospace;
    font-family: var(--font);
    & :is(p, li, .callout, dd, td) { line-height: var(--line); }
  }`;
  const headings = HEADINGS.map(({ from, line }, i) => {
    const scripts = SCRIPTS.filter(
      (script) => script.line >= from && script.line < (HEADINGS[i - 1]?.from ?? Infinity),
    );
    return `${any(scripts)} :is(h1, h2, h3, summary):not(.welcome h1) { line-height: ${line}; }`;
  });
  return [...own, shared, ...headings].join('\n');
}
