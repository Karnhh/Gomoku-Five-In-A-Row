// What a careful eye would notice on a page. What runs inside the page (page.evaluate) can only use
// what is in the function itself. look.spec.ts plants faults to prove that they are found.
import { expect } from '@playwright/test';
import type { Page } from '@playwright/test';

/**
 * The screen shows what was done last. WebKit for Linux now and then draws nothing for seconds after it
 * was started: the page answers, but what waits for a picture, such as a ResizeObserver, waits too.
 */
export const drawn = (page: Page) =>
  page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))));

/** Wait until a page has its content and its fonts. */
export async function settled(page: Page): Promise<void> {
  await expect(page.locator('main').first()).toBeVisible();
  await expect(page.locator('.skeleton')).toHaveCount(0);
  await page.evaluate(() => document.fonts.ready.then(() => undefined));
  await drawn(page);
}

/** Open every folded part of the page, so that what is in it is checked too. */
export const unfold = (page: Page) =>
  page.evaluate(() => {
    for (const part of document.querySelectorAll<HTMLDetailsElement>('main details')) part.open = true;
  });

/** Expect a page without faults, giving it a moment to finish moving. */
export async function expectGoodLayout(page: Page, where: string): Promise<void> {
  await drawn(page);
  await expect.poll(() => page.evaluate(layoutFaults), { message: where, timeout: 3000 }).toEqual([]);
}

/** No line starts with a mark that belongs to the word before it, or ends with one that opens the next. */
export async function expectGoodLines(page: Page, where: string): Promise<void> {
  await drawn(page);
  await expect.poll(() => page.evaluate(lineFaults), { message: where, timeout: 3000 }).toEqual([]);
}

export async function expectReadableColors(page: Page, where: string): Promise<void> {
  await expect.poll(() => page.evaluate(contrastFaults), { message: where, timeout: 3000 }).toEqual([]);
}

/**
 * Expect every box that shortens a long text to leave the feet of its letters alone. Too little is lost
 * to measure, so this compares pictures: as it is, and with the letters let out of the box.
 */
export async function expectWholeLetters(page: Page, where: string): Promise<void> {
  const boxes = await page.evaluateHandle(() =>
    [...document.querySelectorAll<HTMLElement>('main *')].filter(
      (e) => getComputedStyle(e).textOverflow === 'ellipsis' && e.checkVisibility() && e.innerText.trim(),
    ),
  );
  const count = await boxes.evaluate((all) => all.length);
  expect(count, `${where}: boxes that shorten a text`).toBeGreaterThan(0);
  for (let i = 0; i < count; i += 1) {
    const box = await boxes.evaluateHandle((all, n) => all[n], i);
    if (await box.evaluate((e) => getComputedStyle(e).overflowY === 'visible')) continue; // cuts sideways only
    // to the middle of the screen, where the pictures have room above and below it
    await box.evaluate((e) => e.scrollIntoView({ block: 'center' }));
    const place = await box.boundingBox();
    if (!place || place.height < 6) continue; // only for screen readers
    const { x, width } = place;
    // and 1px of the box itself: its edge can lie between two pixels, and that is where a foot is lost
    const around = [
      { x, width, y: place.y - 8, height: 9 },
      { x, width, y: place.y + place.height - 1, height: 9 },
    ];
    const pictures = async () => {
      const taken: string[] = [];
      for (const clip of around) taken.push((await page.screenshot({ clip })).toString('base64'));
      return taken;
    };
    // again if something else changed there between the pictures
    await expect(async () => {
      const now = await pictures();
      await box.evaluate((e) => e.style.setProperty('overflow', 'clip visible', 'important'));
      const whole = await pictures();
      await box.evaluate((e) => e.style.removeProperty('overflow'));
      const lost = await page.evaluate(differentPixels, [now, whole]);
      expect(lost, `${where}: pixels cut off "${await box.innerText()}"`).toBe(0);
    }).toPass({ timeout: 5000 });
  }
}

/** How many pixels differ clearly; browsers do not draw the same letter twice in quite the same shades. */
async function differentPixels([before, after]: string[][]): Promise<number> {
  const pixels = async (picture: string) => {
    const bytes = Uint8Array.from(atob(picture), (c) => c.charCodeAt(0));
    const image = await createImageBitmap(new Blob([bytes], { type: 'image/png' }));
    const canvas = new OffscreenCanvas(image.width, image.height).getContext('2d')!;
    canvas.drawImage(image, 0, 0);
    return canvas.getImageData(0, 0, image.width, image.height).data;
  };
  let different = 0;
  for (let i = 0; i < before.length; i += 1) {
    const [a, b] = [await pixels(before[i]), await pixels(after[i])];
    for (let p = 0; p < a.length; p += 4)
      if ([0, 1, 2].some((color) => Math.abs(a[p + color] - b[p + color]) > 64)) different += 1;
  }
  return different;
}

/** Text that is cut off, lies over other text or leaves its box, buttons and links that cover each other, a
 *  page that scrolls sideways, raw keys. */
export function layoutFaults(): string[] {
  // The learning pages put off sections far from view (.t-section): lay them out before measuring.
  for (const section of document.querySelectorAll<HTMLElement>('.t-section'))
    section.style.contentVisibility = 'visible';
  // Not every device can hyphenate every language, so tables have to fit without it. Safari measures a
  // table again only when it is shown anew.
  for (const table of document.querySelectorAll<HTMLElement>('table'))
    if (getComputedStyle(table).hyphens === 'auto') {
      table.style.hyphens = 'manual';
      table.style.display = 'none';
      table.getBoundingClientRect();
      table.style.display = '';
    }

  const faults = new Set<string>();
  const screen = document.documentElement.clientWidth;
  const tooWide = document.documentElement.scrollWidth - window.innerWidth;
  if (tooWide > 0) faults.add(`the page is ${tooWide}px too wide`);

  const quote = (text: string) => `"${[...text].slice(0, 30).join('')}"`;

  // A section draws nothing outside its box, and the marks of some scripts rise far above a heading's line.
  const pen = document.createElement('canvas').getContext('2d')!;
  for (const section of document.querySelectorAll('.t-section')) {
    const heading = section.querySelector('h2, h3');
    if (!heading) continue;
    const { font, lineHeight } = getComputedStyle(heading);
    pen.font = font;
    const ink = pen.measureText(heading.textContent);
    const half = (parseFloat(lineHeight) - ink.fontBoundingBoxAscent - ink.fontBoundingBoxDescent) / 2;
    const top = heading.getBoundingClientRect().top + half + ink.fontBoundingBoxAscent - ink.actualBoundingBoxAscent;
    if (top < section.getBoundingClientRect().top) faults.add(`${quote(heading.textContent)} is cut at the top`);
  }
  const upwards = function* (element: Element | null) {
    for (let e = element; e && e !== document.documentElement; e = e.parentElement) yield e;
  };
  const isShown = (element: Element) => {
    for (const e of upwards(element)) {
      const style = getComputedStyle(e);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.05) return false;
      // the folded part of <details>
      if (e.parentElement instanceof HTMLDetailsElement && !e.parentElement.open && e.tagName !== 'SUMMARY')
        return false;
      // text only for screen readers
      const clipped = style.clipPath !== 'none' || style.clip !== 'auto';
      if (style.position === 'absolute' && clipped && (e as HTMLElement).offsetWidth <= 2) return false;
    }
    return true;
  };

  /** The part of a line that is not scrolled out of sight inside a frame of its own. */
  const inSight = (line: DOMRect, element: Element): DOMRect => {
    let { left, top, right, bottom } = line;
    for (const e of upwards(element)) {
      if (e === document.body || !/auto|scroll/.test(getComputedStyle(e).overflowY)) continue;
      const frame = e.getBoundingClientRect();
      [left, right] = [Math.max(left, frame.left), Math.min(right, frame.right)];
      [top, bottom] = [Math.max(top, frame.top), Math.min(bottom, frame.bottom)];
    }
    return new DOMRect(left, top, Math.max(0, right - left), Math.max(0, bottom - top));
  };

  const isFixed = (element: Element) =>
    [...upwards(element)].some((e) => /fixed|sticky/.test(getComputedStyle(e).position));

  type Seen = { lines: DOMRect[]; fixed: boolean };
  const covers = (a: Seen, b: Seen) =>
    a.fixed === b.fixed && // the menu stays above a page that scrolls
    a.lines.some((p) =>
      b.lines.some((q) => {
        const width = Math.min(p.right, q.right) - Math.max(p.left, q.left);
        const height = Math.min(p.bottom, q.bottom) - Math.max(p.top, q.top);
        return width > 3 && height > Math.min(p.height, q.height) * 0.45;
      }),
    );

  // every piece of text that can be seen; behind a dialog nothing counts
  const root = document.querySelector('dialog[open], [aria-modal=true]') ?? document.body;
  const texts: { text: string; element: Element; lines: DOMRect[]; fixed: boolean }[] = [];
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const node = walker.currentNode;
    const element = node.parentElement;
    const text = (node.textContent ?? '').replace(/[\u00ad\u200b\u2060]/g, '').trim();
    if (!text || !element || element.closest('script, style, svg, option') || !isShown(element)) continue;
    const range = document.createRange();
    range.selectNodeContents(node);
    // a line scrolled more than halfway out of sight is not judged by what is left of it
    const lines = [...range.getClientRects()]
      .map((line) => ({ seen: inSight(line, element), height: line.height }))
      .filter(({ seen, height }) => seen.width > 1 && seen.height > Math.max(1, height / 2))
      .map(({ seen }) => seen);
    if (lines.length) texts.push({ text, element, lines, fixed: isFixed(element) });
  }

  for (const { text, element, lines } of texts) {
    const parents = [...upwards(element)];
    const scrolls = parents.some((e) => e !== document.body && getComputedStyle(e).overflowX !== 'visible');
    if (!scrolls && lines.some((line) => line.right > screen + 1 || line.left < -1))
      faults.add(`${quote(text)} is outside the page`);

    const box = element.closest('button, .btn, .callout, .card, .player, .status, .notice, .exit-dialog, td, th');
    const edge = box?.getBoundingClientRect();
    const leaves = (line: DOMRect) =>
      edge &&
      (line.right > edge.right + 1.5 ||
        line.left < edge.left - 1.5 ||
        // the room a font keeps around its letters may reach out: 6px for hieroglyphs, whose signs do not
        line.bottom > edge.bottom + 6 ||
        line.top < edge.top - 6);
    if (lines.some(leaves)) faults.add(`${quote(text)} leaves its box`);

    const cut = parents.some((e) => {
      const { overflowX, overflowY } = getComputedStyle(e);
      const frame = e.getBoundingClientRect();
      if (frame.width <= 2 || e.matches('.hint-peek')) return false; // the folded advice shortens its score
      return lines.some(
        (line) =>
          (/hidden|clip/.test(overflowX) && (line.right > frame.right + 1.5 || line.left < frame.left - 1.5)) ||
          (/hidden|clip/.test(overflowY) && (line.bottom > frame.bottom + 4 || line.top < frame.top - 4)),
      );
    });
    if (cut) faults.add(`${quote(text)} is cut off`);
  }

  texts.forEach((a, i) => {
    for (const b of texts.slice(i + 1)) if (covers(a, b)) faults.add(`${quote(a.text)} lies over ${quote(b.text)}`);
  });

  // buttons and links with only an icon have no text to compare
  const controls = [...root.querySelectorAll('a, button, input, select, summary')].filter(isShown).map((element) => ({
    element,
    name: quote(element.getAttribute('aria-label') ?? element.textContent ?? ''),
    lines: [...element.getClientRects()].map((line) => inSight(line, element)),
    fixed: isFixed(element),
  }));
  controls.forEach((a, i) => {
    for (const b of controls.slice(i + 1))
      if (!a.element.contains(b.element) && covers(a, b)) faults.add(`the control ${a.name} covers ${b.name}`);
  });

  const raw = document.body.innerText.match(/\{\w+[,}]|\b(common|online|play|multiplayer)\.[a-z]\w{4,}|undefined|NaN/);
  if (raw) faults.add(`the page shows "${raw[0]}"`);
  return [...faults];
}

/** Lines of running text that start or end with the wrong mark. */
export function lineFaults(): string[] {
  const starts = /^[、。，．」』）】！？：；・ー々,.!?:;)\]»%ๆฯ।᱾·᛫᛬،؛؟ぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
  const ends = /[「『（【([]$/;
  const mayaWord = /^[ʼａ-ｚ]+$/; // its letters make signs together, so a line never ends within it
  const faults = new Set<string>();
  const range = document.createRange();
  for (const block of document.querySelectorAll('h1, h2, h3, p, li, td, th, summary, button, a.btn, .muted')) {
    const lines: string[] = [];
    const walker = document.createTreeWalker(block, NodeFilter.SHOW_TEXT);
    let [bottom, middle] = [-Infinity, -Infinity];
    while (walker.nextNode()) {
      const text = walker.currentNode.textContent ?? '';
      if (walker.currentNode.parentElement!.closest('svg, code')) continue;
      let at = 0;
      let seen = 0; // where the last letter with a place of its own ended
      for (const letter of text) {
        range.setStart(walker.currentNode, at);
        range.setEnd(walker.currentNode, (at += letter.length));
        const box = range.getClientRects()[0];
        if (!box?.width || !letter.trim()) continue;
        if (box.top > middle && box.bottom > bottom + 4) {
          lines.push(''); // below the line so far
          if (seen && mayaWord.test(text.slice(seen - 1, at))) faults.add(`a line ends within "${text.slice(0, at)}"`);
        }
        [bottom, middle] = [box.bottom, box.top + box.height / 2];
        seen = at;
        lines[lines.length - 1] += letter;
      }
    }
    lines.forEach((line, i) => {
      if (i > 0 && starts.test(line)) faults.add(`a line starts with "${line.slice(0, 20)}"`);
      if (i < lines.length - 1 && ends.test(line)) faults.add(`a line ends with "${line.slice(-20)}"`);
    });
  }
  return [...faults];
}

/** Text whose color is too close to what is behind it, by the WCAG AA limits of 4.5, or 3 for large text. */
export function contrastFaults(): string[] {
  type Color = [red: number, green: number, blue: number, alpha: number];
  const canvas = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const parse = (color: string): Color => {
    canvas.clearRect(0, 0, 1, 1);
    canvas.fillStyle = color;
    canvas.fillRect(0, 0, 1, 1);
    const [red, green, blue, alpha] = canvas.getImageData(0, 0, 1, 1).data;
    return [red, green, blue, alpha / 255];
  };
  const mix = (top: Color, below: Color): Color => {
    const [red, green, blue] = [0, 1, 2].map((i) => top[i] * top[3] + below[i] * (1 - top[3]));
    return [red, green, blue, 1];
  };
  const brightness = (color: Color) => {
    const [red, green, blue] = color.slice(0, 3).map((value) => {
      const v = value / 255;
      return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
  };

  const faults = new Set<string>();
  const pageColor = parse(getComputedStyle(document.documentElement).backgroundColor);
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  while (walker.nextNode()) {
    const element = walker.currentNode.parentElement;
    const text = (walker.currentNode.textContent ?? '').trim();
    if (!text || !element || element.closest('script, style, svg, [aria-hidden=true], :disabled')) continue;
    if (element.closest('details:not([open])') && !element.closest('summary')) continue;
    if (!element.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
    const { width, height } = element.getBoundingClientRect();
    if (width < 3 || height < 3) continue;

    let opacity = 1;
    const layers: Color[] = [];
    for (let e: Element | null = element; e; e = e.parentElement) {
      const style = getComputedStyle(e);
      opacity *= Number(style.opacity);
      const color = parse(style.backgroundColor);
      if (color[3] > 0) layers.push(color);
      if (color[3] === 1 || style.position === 'fixed') break;
    }
    const behind = layers.reduceRight((below, layer) => mix(layer, below), pageColor);
    if (behind[3] < 1) continue; // cannot tell

    const style = getComputedStyle(element);
    const [red, green, blue, alpha] = parse(style.color);
    const [a, b] = [brightness(mix([red, green, blue, alpha * opacity], behind)), brightness(behind)];
    const contrast = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    const size = parseFloat(style.fontSize);
    const large = size >= 24 || (size >= 18.6 && Number(style.fontWeight) >= 700);
    if (contrast < (large ? 3 : 4.5) - 0.05)
      faults.add(`"${text.slice(0, 30)}" has a contrast of ${contrast.toFixed(2)}`);
  }
  return [...faults];
}
