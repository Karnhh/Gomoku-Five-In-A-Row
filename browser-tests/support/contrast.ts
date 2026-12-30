// Text whose color is too close to what is behind it, by the WCAG AA limits of 4.5, or 3 for large text. All of it
// runs inside the page (inPage.ts).
import type { Check } from './inPage.ts';

type Color = [red: number, green: number, blue: number, alpha: number];

/** Reads a color of a stylesheet, however it is written. */
function colorReader(): (color: string) => Color {
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  return (color) => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = canvas.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha / 255];
  };
}

function mix(top: Color, below: Color): Color {
  const [red, green, blue] = [0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3]));
  return [red, green, blue, 1];
}

/** The relative luminance of WCAG 2.2: https://www.w3.org/TR/WCAG22/#dfn-relative-luminance */
function brightness(color: Color): number {
  const [red, green, blue] = color.slice(0, 3).map((value) => {
    const part = value / 255;
    return part <= 0.03928 ? part / 12.92 : ((part + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** The contrast ratio of WCAG, from 1 to 21. */
function contrastOf(one: Color, other: Color): number {
  const [dark, light] = [brightness(one), brightness(other)].sort((a, b) => a - b);
  return (light + 0.05) / (dark + 0.05);
}

/** The elements whose text can be seen, with that text. */
function readableTexts(): { element: Element; text: string }[] {
  const texts: { element: Element; text: string }[] = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    const text = (walker.currentNode.textContent ?? '').trim();
    if (!text || !element || element.closest('script, style, svg, [aria-hidden=true], :disabled')) continue;
    if (element.closest('details:not([open])') && !element.closest('summary')) continue;
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const { width, height } = element.getBoundingClientRect();
    if (width >= 3 && height >= 3) texts.push({ element, text });
  }
  return texts;
}

/** What is behind an element, and how much its parents let through. */
function backgroundOf(element: Element, parse: (color: string) => Color): { behind: Color; opacity: number } {
  let opacity = 1;
  const layers: Color[] = [];
  for (let at: Element | null = element; at; at = at.parentElement) {
    const style = getComputedStyle(at);
    opacity *= Number(style.opacity);
    const color = parse(style.backgroundColor);
    if (color[3] > 0) layers.push(color);
    if (color[3] === 1 || style.position === 'fixed') break;
  }
  const pageColor = parse(getComputedStyle(document.documentElement).backgroundColor);
  return { behind: layers.reduceRight((below, layer) => mix(layer, below), pageColor), opacity };
}

/** Every text of the page that is too pale for what is behind it. */
function look(): string[] {
  const parse = colorReader();
  const faults = readableTexts().flatMap(({ element, text }) => {
    const { behind, opacity } = backgroundOf(element, parse);
    if (behind[3] < 1) return []; // cannot tell
    const { color, fontSize, fontWeight } = getComputedStyle(element);
    const [red, green, blue, alpha] = parse(color);
    const contrast = contrastOf(mix([red, green, blue, alpha * opacity], behind), behind);
    const size = parseFloat(fontSize);
    const isLarge = size >= 24 || (size >= 18.6 && Number(fontWeight) >= 700);
    // WCAG 2.2 asks for 4.5, or for 3 where the text is large; a little is left for rounding
    const isPale = contrast < (isLarge ? 3 : 4.5) - 0.05;
    return isPale ? [`"${text.slice(0, 30)}" has a contrast of ${contrast.toFixed(2)}`] : [];
  });
  return [...new Set(faults)];
}

/** The check of all colors of a page. */
export const CONTRAST: Check = {
  look,
  uses: [colorReader, mix, brightness, contrastOf, readableTexts, backgroundOf],
};
