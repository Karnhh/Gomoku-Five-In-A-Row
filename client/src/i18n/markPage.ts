// What the page says about its language.
import type { Lang } from './catalog.ts';
import { direction, languageFor } from './languages.ts';

/** Tells browsers and stylesheets what the page is written in: its language, its direction and its traits. */
export function markPage(root: HTMLElement, lang: Lang): void {
  root.lang = lang;
  root.dir = direction(lang);
  root.dataset.traits = languageFor(lang).traits?.join(' ') ?? '';
}
