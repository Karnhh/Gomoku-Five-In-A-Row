// The letters of a page come from one font: a word with some letters of another font looks broken. The fonts of this
// Mac or that phone hide such a gap, so the files themselves are asked.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { allLanguages, type Language } from './catalog.ts';
import { textsOf } from './testTexts.ts';
import { charactersOf } from './woff2.ts';
import { FONT_FACES } from './writeFontFaces.ts';

const SITE_FONT = 'IBM Plex Sans Thai';
const WEIGHTS = [400, 500, 600, 700];
const require = createRequire(import.meta.url);

interface Face {
  family: string;
  weight: number;
  characters: ReadonlySet<number>;
}

/** The fonts that a stylesheet names, each with the characters that a browser takes from its file. */
function facesIn(stylesheet: URL): Face[] {
  const valueOf = (rule: string, name: string) => rule.match(new RegExp(`${name}:\\s*([^;]+);`))?.[1];
  return [...readFileSync(stylesheet, 'utf8').matchAll(/@font-face\s*\{([^}]+)\}/g)].flatMap(([, rule]) => {
    const path = rule.match(/url\(['"]?([^'")]+\.woff2)/)?.[1];
    if (!path) return [];
    const file = path.startsWith('@') ? pathToFileURL(require.resolve(path)) : new URL(path, stylesheet);
    const ranges = valueOf(rule, 'unicode-range')
      ?.split(',')
      .map((range) => range.trim().slice(2).split('-'))
      .map(([from, to = from]) => [parseInt(from, 16), parseInt(to, 16)]);
    const isAskedFor = (char: number) => !ranges || ranges.some(([from, to]) => from <= char && char <= to);
    return {
      family: valueOf(rule, 'font-family')!.replaceAll(/['"]/g, ''),
      weight: Number(valueOf(rule, 'font-weight')),
      characters: new Set([...charactersOf(readFileSync(file))].filter(isAskedFor)),
    };
  });
}

const faces = [
  FONT_FACES,
  ...WEIGHTS.map((weight) => pathToFileURL(require.resolve(`@fontsource/ibm-plex-sans-thai/${weight}.css`))),
].flatMap(facesIn);

/** Not the raised and lowered ones of the formulas, nor the wide ones that stand for the signs of Irulegi. */
const LETTERS = /(?![\uff21-\uff5a])(?=[\p{Lu}\p{Ll}])[\p{Script=Latin}\p{Script=Cyrillic}]/gu;

/** Languages whose pages are set in the fonts of the device. */
const onDeviceFonts = [
  ...readFileSync(new URL('./device-latin.css', import.meta.url), 'utf8').matchAll(/\[lang\|?='([^']+)'\]/g),
].map(([, code]) => code);

test('every Latin and Cyrillic letter is in the font of the site, in each weight', () => {
  assert.ok(onDeviceFonts.length > 0);
  const gaps: string[] = [];
  for (const { code, font } of allLanguages as readonly Language[]) {
    if (onDeviceFonts.includes(code)) continue;
    const texts = textsOf(code);
    texts.delete('photo.cameraSideWords'); // from the names a device gives its cameras
    const letters = new Set([...texts.values()].join('').match(LETTERS));
    for (const weight of WEIGHTS) {
      const served = faces.filter((face) => face.weight === weight && [SITE_FONT, font?.family].includes(face.family));
      const lacking = [...letters].filter(
        (letter) => !served.some((face) => face.characters.has(letter.codePointAt(0)!)),
      );
      if (lacking.length) gaps.push(`${code} ${weight}: ${lacking.join(' ')}`);
    }
  }
  assert.deepEqual(gaps, []);
});

test('the font of marked letters has those of Marshallese, in each weight', () => {
  const marks = faces.filter(({ family }) => family === 'Marked Letters');
  assert.deepEqual(
    marks.map(({ weight }) => weight),
    WEIGHTS,
  );
  for (const { characters, weight } of marks) {
    for (const letter of 'MmNnOo\u0327\u0304') assert.ok(characters.has(letter.codePointAt(0)!), `${letter} ${weight}`);
  }
});
