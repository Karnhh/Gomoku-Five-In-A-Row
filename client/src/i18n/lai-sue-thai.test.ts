import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { keepTogether } from '../../../shared/text.ts';
import { format, writeNumber } from './format.ts';
import { searchKey } from './lai-sue-thai/spelling.ts';
import { allLanguages } from './languages.ts';
import { charactersOf } from './woff2.ts';

const LANG = 'th-x-laisue';
const read = (path: string) => readFileSync(new URL(path, import.meta.url));
const folder = new URL(`../locales/${LANG}/`, import.meta.url);
const texts = readdirSync(folder).flatMap((file) =>
  Object.entries<string>(JSON.parse(readFileSync(new URL(file, folder), 'utf8'))).map(
    ([key, text]) => [`${file} ${key}`, text] as const,
  ),
);
/** What browsers call the cameras, in today's words. */
const CAMERAS = 'photo.json cameraSideWords';
const names = allLanguages.flatMap((l) => ('names' in l && LANG in l.names ? [l.names[LANG]] : []));

const [, spelling, same] = read(`../locales/${LANG}.md`)
  .toString()
  .split(/## Words spelled .+\n/);
/** Each word of the texts with today's spelling. */
const words = new Map([
  ...[...spelling.matchAll(/^\| +([ก-๎]+) +\| +([ก-๎]+) +\|$/gm)].map(([, old, today]) => [old, today] as const),
  ...(same.match(/[ก-๎]+/g) ?? []).map((word) => [word, word] as const),
]);

test('the font has every Thai letter the site shows, in both weights', () => {
  const shown = texts.filter(([key]) => key !== CAMERAS).map(([, text]) => text);
  const used = new Set([...shown, ...names, '๐๑๒๓๔๕๖๗๘๙\u200b\u2060'].join(''));
  for (const weight of [400, 700]) {
    const font = charactersOf(read(`./lai-sue-thai/lai-sue-thai-${weight}.woff2`));
    const missing = [...used].filter((c) => /[\u0e00-\u0e7f\u200b\u2060]/.test(c) && !font.has(c.codePointAt(0)!));
    assert.deepEqual(missing, [], 'the inscription does not have them');
  }
});

test('every word is in the word list, set apart from the next', () => {
  assert.ok(words.size > 400);
  for (const [key, text] of texts)
    for (const word of text.replaceAll('\u0e3a', '').match(/[ก-๎]+/g) ?? [])
      assert.ok(words.has(word) || key === CAMERAS, `${key}: ${word}`);
});

test('a cluster is marked wherever its vowel stands in front', () => {
  // the first consonant would otherwise be left behind: ก + ิ + ล
  for (const [key, text] of texts)
    for (const word of text.match(/[ก-๎]+/g) ?? [])
      assert.ok(!/^เ?(?:[กขคตปผพ][รล]|ห[งญนมยรลว]|อย|จร)[ิ-ู]/.test(word), `${key}: ${word}`);
});

test('no text is left in letters, except the names and formulas Persian keeps too', () => {
  const persian = new Map<string, string>(
    readdirSync(new URL('../locales/fa/', import.meta.url)).flatMap((file) =>
      Object.entries<string>(JSON.parse(read(`../locales/fa/${file}`).toString())).map(
        ([key, text]): [string, string] => [`${file} ${key}`, text],
      ),
    ),
  );
  const letters = (text: string) =>
    text.replace(/\{\w+, (?:plural|select),|(?:\w+|=\d) (?=\{)|\{\w+\}|<\/?b>/g, ' ').match(/[A-Za-z]+/g) ?? [];
  for (const [key, text] of texts) {
    if (key === CAMERAS) continue;
    const kept = new Set(['Gomoku', ...letters(persian.get(key)!)]);
    for (const word of letters(text)) assert.ok(kept.has(word), `${key}: ${word}`);
  }
});

test('a line can break only between words', () => {
  assert.equal(keepTogether('วาง\u200bหมาก', LANG), 'ว\u2060า\u2060ง\u200bห\u2060ม\u2060า\u2060ก');
  assert.equal(keepTogether('ก\u0e3aลิ้ง', LANG), 'ก\u0e3a\u2060ลิ้\u2060ง');
  assert.equal(keepTogether('น้ำ\u200bดี', LANG), 'น้ำ\u200bดี');
  for (const [key, text] of texts)
    for (const part of keepTogether(text, LANG).split(/[^ก-๎\u2060]+/))
      assert.ok(!/[ก-ฮะาเแโไใ][ิ-ฺ่้]*[ก-ฮะาเแโไใ]/.test(part), `${key}: ${part}`);
});

test('a number stays with what it counts, and sentences count in Thai digits', () => {
  assert.equal(keepTogether(format('{n, plural, other {# ตา}}', { n: 12 }, LANG), LANG), '๑๒\u00a0ต\u2060า');
  assert.equal(writeNumber(85_821.5, LANG, 1), '๘๕,๘๒๑.๕');
});

test('a search finds a word in either spelling', () => {
  for (const [old, today] of words) assert.equal(searchKey(today), searchKey(old), `${today} and ${old}`);
  assert.equal(searchKey(keepTogether('ข\u200bดาน', LANG)), searchKey('กระดาน'));
  assert.equal(searchKey('เล่น'), searchKey('เหล้น'));
});

test('no style names a tag with an x in :lang(), which Safari never matches', () => {
  const styles = readdirSync(new URL('../', import.meta.url), { recursive: true, encoding: 'utf8' });
  for (const file of styles.filter((name) => name.endsWith('.css')))
    assert.doesNotMatch(read(`../${file}`).toString(), /:lang\([^)]*-x-/, file);
});
