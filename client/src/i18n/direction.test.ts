// The page is mirrored for right-to-left languages. A rule with "left" or "right" in it would stay
// where it is, so the stylesheets use the logical properties instead.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { siteStylesheets } from '../styles/testStylesheets.ts';

const src = new URL('../', import.meta.url);
/** The rules of a stylesheet with a side of the screen in them. */
function physicalRules(css: string): string[] {
  const plain = css.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  return [...plain.matchAll(/\{([^{}]*)\}/g)].flatMap(({ 1: body, index }) => {
    const line = plain.slice(0, index).split('\n').length;
    const wrong = body
      .split(';')
      .map((rule) => rule.trim())
      .filter(isPhysical);
    return wrong.map((rule) => `near line ${line}: ${rule}`);
  });
}

function isPhysical(rule: string): boolean {
  if (/^text-align\s*:\s*(?:left|right)$/.test(rule)) return true;
  // the notch is on the same side of the phone in every language
  return /^(?:margin|padding)-(?:left|right)\s*:/.test(rule) && !rule.includes('safe-area-inset');
}

for (const file of [...siteStylesheets, 'scenery/scenery.css', 'scenery/admin.css']) {
  test(`${file}: spacing and alignment follow the reading direction`, () => {
    const wrong = physicalRules(readFileSync(new URL(file, src), 'utf8'));
    assert.deepEqual(wrong, [], 'use margin-inline-start, padding-inline-end, text-align: start …');
  });
}
