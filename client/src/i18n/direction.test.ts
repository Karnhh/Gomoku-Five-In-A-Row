// The page is mirrored for right-to-left languages. A rule with "left" or "right" in it would stay
// where it is, so the stylesheets use the logical properties instead.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const src = new URL('../', import.meta.url);
const PHYSICAL = /^(margin|padding)-(left|right)$/;
/** The board-reading diagram is a drawing. It keeps its direction in every language. */
const DRAWING = /\.(arch|anode)/;

for (const file of ['styles.css', 'studio.css', 'scenery/scenery.css', 'scenery/admin.css'])
  test(`${file}: spacing and alignment follow the reading direction`, () => {
    const css = readFileSync(new URL(file, src), 'utf8').replace(/\/\*[\s\S]*?\*\//g, (c) => c.replace(/[^\n]/g, ' '));
    const wrong: string[] = [];
    for (const { 1: selector, 2: body, index } of css.matchAll(/([^{}]*)\{([^{}]*)\}/g)) {
      if (DRAWING.test(selector)) continue;
      for (const rule of body.split(';')) {
        const [name, value = ''] = rule.split(':').map((part) => part.trim());
        // the notch is on the same side of the phone in every language
        const physical = PHYSICAL.test(name) && !value.includes('safe-area-inset');
        if (physical || (name === 'text-align' && /^(left|right)$/.test(value)))
          wrong.push(`near line ${css.slice(0, index).split('\n').length}: ${name}: ${value}`);
      }
    }
    assert.deepEqual(wrong, [], 'use margin-inline-start, padding-inline-end, text-align: start …');
  });
