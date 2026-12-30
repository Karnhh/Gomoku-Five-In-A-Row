// Safari can keep the layout of an earlier window size, after a phone is turned or a window resized, on
// pages with container queries: game-layout.css says what to use instead.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';

const SRC = new URL('../', import.meta.url);

for (const file of readdirSync(SRC, { recursive: true, encoding: 'utf8' }).filter((name) => name.endsWith('.css'))) {
  test(`${file}: no rule asks for the size of a container`, () => {
    const rules = readFileSync(new URL(file, SRC), 'utf8').replace(/\/\*[^]*?\*\//g, '');
    assert.doesNotMatch(rules, /@container|\bcontainer(-type|-name)?:|\dcq(w|h|i|b|min|max)\b/);
  });
}
