// In Tahitian a long vowel or an 'eta makes another word: "maita’i" is good, "maitai" is nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { textsOf } from './testTexts.ts';

/** Words that differ in nothing else and are both meant. */
const BOTH = new Set([
  'taviri', // taviri, a game of chance; tāviri, a key
  'thai', // reo Thaï, the language; Lai Sue Thai, a name
]);

test('no word is written in two ways', () => {
  const spellings = new Map<string, Set<string>>();
  for (const text of textsOf('ty').values()) {
    for (const [word] of text
      .replace(/\{\w+\}|<[^>]+>/g, ' ')
      .toLowerCase()
      .matchAll(/[\p{L}’]+/gu)) {
      const bare = word.normalize('NFD').replace(/[\p{M}’]/gu, '');
      // among the shortest words many differ only so: ’āpī is new, ’api a page
      if (bare.length > 3 && !BOTH.has(bare)) spellings.set(bare, (spellings.get(bare) ?? new Set()).add(word));
    }
  }
  assert.ok(spellings.size > 300);
  for (const words of spellings.values()) assert.equal(words.size, 1, [...words].join(' and '));
});
