import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { siteStylesheets } from '../styles/testStylesheets.ts';

const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');

// Drawn full-width behind the home page and again in the theme panel, the filtered mountains
// cut the theme reveal to about 10 frames a second in Safari.
test('scene previews never share the filtered mountains with the home page', () => {
  const files = ['./scenery.css', './seasons.css', './festivals.css', ...siteStylesheets.map((file) => `../${file}`)];
  const css = files.map(read).join('\n');
  const previews = [...css.matchAll(/([^{}]*\.scene-sample[^{}]*)\{([^{}]*)\}/g)].map((rule) => rule[2]);
  assert.ok(previews.some((body) => body.includes('landscape-small.svg')));
  assert.ok(previews.every((body) => !body.includes('/landscape.svg')));
  assert.doesNotMatch(read('./landscape-small.svg'), /<filter|filter=/);
});
