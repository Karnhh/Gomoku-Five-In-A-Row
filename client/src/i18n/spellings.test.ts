import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { withoutMarks } from './samoan/marks.ts';
import { readTexts } from './textFiles.ts';
import { charactersOf } from './woff2.ts';
import { inSpelling, SPELLED } from './writeSpellings.ts';

test('takes the marks off Samoan, and nothing else', () => {
  assert.equal(
    withoutMarks('O le taʻaloga a Sāmoa, ʻĀiga: {n} × 10⁵ “ʻōʻō”'),
    'O le taaloga a Samoa, Aiga: {n} × 10⁵ “oo”',
  );
  assert.equal(withoutMarks('José, naïve'), 'José, naïve');
});

test('the texts in a second spelling are those of the first', () => {
  for (const lang of Object.keys(SPELLED))
    for (const [file, texts] of inSpelling(lang))
      assert.deepEqual(readTexts(`${lang}/${file}`), texts, `${lang}/${file}: run client/src/i18n/writeSpellings.ts`);
});

test('both weights of the Samoan font have the glottal stop', () => {
  for (const weight of [400, 700]) {
    const font = readFileSync(new URL(`./samoan/glottal-stop-${weight}.woff2`, import.meta.url));
    assert.deepEqual([...charactersOf(font)], ['ʻ'.codePointAt(0)]);
  }
});
