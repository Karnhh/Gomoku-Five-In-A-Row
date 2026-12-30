// Text that is cut off, lies over other text or leaves its box, buttons and links that cover each other, a page
// that scrolls sideways, raw keys. All of it runs inside the page (inPage.ts).
import type { Check } from './inPage.ts';

/** Something that can be seen: a piece of text or a control, line by line. */
interface Seen {
  name: string;
  element: Element;
  lines: DOMRect[];
  fixed: boolean;
}

function quote(text: string): string {
  return `"${[...text].slice(0, 30).join('')}"`;
}

function* upwards(element: Element | null): Generator<Element> {
  for (let at = element; at && at !== document.documentElement; at = at.parentElement) yield at;
}

/** Text only for screen readers. */
function isOnlySpoken(element: Element, { position, clipPath, clip }: CSSStyleDeclaration): boolean {
  const clipped = clipPath !== 'none' || clip !== 'auto';
  return position === 'absolute' && clipped && (element as HTMLElement).offsetWidth <= 2;
}

function isShown(element: Element): boolean {
  for (const box of upwards(element)) {
    const style = getComputedStyle(box);
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.05) return false;
    const parent = box.parentElement;
    const isFolded = parent instanceof HTMLDetailsElement && !parent.open && box.tagName !== 'SUMMARY';
    if (isFolded || isOnlySpoken(box, style)) return false;
  }
  return true;
}

/** The part of a line that is not scrolled out of sight inside a frame of its own. */
function inSight(line: DOMRect, element: Element): DOMRect {
  let { left, top, right, bottom } = line;
  for (const box of upwards(element)) {
    if (box === document.body || !/auto|scroll/.test(getComputedStyle(box).overflowY)) continue;
    const frame = box.getBoundingClientRect();
    [left, right] = [Math.max(left, frame.left), Math.min(right, frame.right)];
    [top, bottom] = [Math.max(top, frame.top), Math.min(bottom, frame.bottom)];
  }
  return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
}

function isFixed(element: Element): boolean {
  return [...upwards(element)].some((box) => /fixed|sticky/.test(getComputedStyle(box).position));
}

function isOver(box: DOMRect, other: DOMRect): boolean {
  const width = Math.min(box.right, other.right) - Math.max(box.left, other.left);
  const height = Math.min(box.bottom, other.bottom) - Math.max(box.top, other.top);
  return width > 3 && height > Math.min(box.height, other.height) * 0.45;
}

function covers(a: Seen, b: Seen): boolean {
  // the menu stays above a page that scrolls
  return a.fixed === b.fixed && a.lines.some((line) => b.lines.some((otherLine) => isOver(line, otherLine)));
}

/** The lines of a piece of text. One scrolled more than halfway out of sight is not judged by what is left of it. */
function linesOf(node: Node, element: Element): DOMRect[] {
  const range = document.createRange();
  range.selectNodeContents(node);
  return [...range.getClientRects()]
    .map((line) => ({ seen: inSight(line, element), height: line.height }))
    .filter(({ seen, height }) => seen.width > 1 && seen.height > Math.max(1, height / 2))
    .map(({ seen }) => seen);
}

function textsIn(root: Element): Seen[] {
  const texts: Seen[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const element = node.parentElement;
    const text = (node.textContent ?? '').replace(/[\u00ad\u200b\u2060]/g, '').trim();
    if (!text || !element || element.closest('script, style, svg, option') || !isShown(element)) continue;
    const lines = linesOf(node, element);
    if (lines.length) texts.push({ name: quote(text), element, lines, fixed: isFixed(element) });
  }
  return texts;
}

/** Buttons and links with only an icon have no text to compare. */
function controlsIn(root: Element): Seen[] {
  return [...root.querySelectorAll('a, button, input, select, summary')].filter(isShown).map((element) => ({
    element,
    name: quote(element.getAttribute('aria-label') ?? element.textContent ?? ''),
    lines: [...element.getClientRects()].map((line) => inSight(line, element)),
    fixed: isFixed(element),
  }));
}

function isOutside({ element, lines }: Seen): boolean {
  const scrolls = [...upwards(element)].some(
    (box) => box !== document.body && getComputedStyle(box).overflowX !== 'visible',
  );
  const { clientWidth } = document.documentElement;
  return !scrolls && lines.some((line) => line.right > clientWidth + 1 || line.left < -1);
}

/** How far the lines may reach over the edge of their box, across and up or down. */
function reaches(lines: DOMRect[], box: DOMRect, across: number, along: number): { x: boolean; y: boolean } {
  return {
    x: lines.some((line) => line.right > box.right + across || line.left < box.left - across),
    y: lines.some((line) => line.bottom > box.bottom + along || line.top < box.top - along),
  };
}

function leavesBox({ element, lines }: Seen): boolean {
  const box = element.closest('button, .btn, .callout, .card, .player, .status, .notice, .exit-dialog, td, th');
  if (!box) return false;
  // the room a font keeps around its letters may reach out: 6px for hieroglyphs, whose signs do not
  const { x, y } = reaches(lines, box.getBoundingClientRect(), 1.5, 6);
  return x || y;
}

function isCut({ element, lines }: Seen): boolean {
  return [...upwards(element)].some((box) => {
    const { overflowX, overflowY } = getComputedStyle(box);
    const frame = box.getBoundingClientRect();
    if (frame.width <= 2 || box.matches('.hint-peek')) return false; // the folded advice shortens its score
    const { x, y } = reaches(lines, frame, 1.5, 4);
    return (x && /hidden|clip/.test(overflowX)) || (y && /hidden|clip/.test(overflowY));
  });
}

/** Lays out what the page puts off, before anything is measured. */
function layOutEverything(): void {
  // the sections of the learning pages that are far from view
  for (const section of document.querySelectorAll<HTMLElement>('.t-section')) {
    section.style.contentVisibility = 'visible';
  }
  // Not every device can hyphenate every language, so tables have to fit without it. Safari measures a
  // table again only when it is shown anew.
  for (const table of document.querySelectorAll<HTMLElement>('table')) {
    if (getComputedStyle(table).hyphens === 'auto') {
      table.style.hyphens = 'manual';
      table.style.display = 'none';
      table.getBoundingClientRect();
      table.style.display = '';
    }
  }
}

/** A section draws nothing outside its box, and the marks of some scripts rise far above a heading's line. */
function cutHeadings(): string[] {
  const pen = document.createElement('canvas').getContext('2d')!;
  return [...document.querySelectorAll('.t-section')].flatMap((section) => {
    const heading = section.querySelector('h2, h3');
    if (!heading) return [];
    const { font, lineHeight } = getComputedStyle(heading);
    pen.font = font;
    const ink = pen.measureText(heading.textContent);
    const half = (parseFloat(lineHeight) - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2;
    const top = heading.getBoundingClientRect().top + half + ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent;
    return top < section.getBoundingClientRect().top ? [`${quote(heading.textContent)} is cut at the top`] : [];
  });
}

/** The page is too wide, or shows the name of a text instead of the text. */
function faultsOfPage(): string[] {
  const faults: string[] = [];
  const tooWide = document.documentElement.scrollWidth - window.innerWidth;
  if (tooWide > 0) faults.push(`the page is ${tooWide}px too wide`);
  const raw = /\{\w+[,}]|\b(common|online|play|multiplayer)\.[a-z]\w{4,}|undefined|NaN/.exec(document.body.innerText);
  if (raw) faults.push(`the page shows "${raw[0]}"`);
  return faults;
}

/** Text that is not where it belongs, or not all of it. */
function faultsOfText(text: Seen): string[] {
  const faults: string[] = [];
  if (isOutside(text)) faults.push(`${text.name} is outside the page`);
  if (leavesBox(text)) faults.push(`${text.name} leaves its box`);
  if (isCut(text)) faults.push(`${text.name} is cut off`);
  return faults;
}

/** Every two of a list. */
function* pairsOf(seen: Seen[]): Generator<[Seen, Seen]> {
  for (const [i, a] of seen.entries()) for (const b of seen.slice(i + 1)) yield [a, b];
}

/** Every fault in the layout of the page. */
function look(): string[] {
  layOutEverything();
  // behind a dialog nothing counts
  const root = document.querySelector('dialog[open], [aria-modal=true]') ?? document.body;
  const texts = textsIn(root);
  const faults = [...faultsOfPage(), ...cutHeadings(), ...texts.flatMap(faultsOfText)];
  for (const [a, b] of pairsOf(texts)) if (covers(a, b)) faults.push(`${a.name} lies over ${b.name}`);
  for (const [a, b] of pairsOf(controlsIn(root))) {
    if (!a.element.contains(b.element) && covers(a, b)) faults.push(`the control ${a.name} covers ${b.name}`);
  }
  return [...new Set(faults)];
}

/** The check of the layout of a page. */
export const LAYOUT: Check = {
  look,
  uses: [
    ...[quote, upwards, isOnlySpoken, isShown, inSight, isFixed, isOver, covers, linesOf, textsIn, controlsIn],
    ...[isOutside, reaches, leavesBox, isCut, layOutEverything, cutHeadings, faultsOfPage, faultsOfText, pairsOf],
  ],
};
