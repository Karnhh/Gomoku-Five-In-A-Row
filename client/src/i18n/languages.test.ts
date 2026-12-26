import assert from 'node:assert/strict';
import { test } from 'node:test';
import { allLanguages, direction, languageName, languages, suited, type Language } from './languages.ts';
import { LanguageSearch } from './languageSearch.ts';

const many = [
  ...languages.filter(({ code }) => !['tr', 'lt', 'tok'].includes(code)),
  { code: 'tr', name: 'Türkçe' },
  { code: 'lt', name: 'Lietuvių' },
  { code: 'tok', name: 'toki pona' },
];
const codes = (typed: string, readers = ['th', 'en']) =>
  new LanguageSearch(many, readers).find(typed).map((l) => l.code);

test('every language has a unique valid tag and its own name', () => {
  assert.equal(new Set(allLanguages.map((l) => l.code)).size, allLanguages.length);
  for (const { code, name } of allLanguages) {
    assert.equal(new Intl.Locale(code).toString(), code);
    assert.ok(name.trim());
  }
});

test('knows which way a language reads, by its script', () => {
  for (const code of ['fa', 'ar', 'he', 'ur', 'yi', 'dv', 'pa-Arab', 'az-Arab', 'syr'])
    assert.equal(direction(code), 'rtl', code);
  for (const code of ['th', 'en', 'de', 'pa-Guru', 'az', 'ja', 'mn-Mong', 'egy'])
    assert.equal(direction(code), 'ltr', code);
});

test('a browser gets its own kind of English', () => {
  for (const tag of ['en', 'en-US', 'en-us', 'en-PH']) assert.equal(suited(tag), 'en-US', tag);
  for (const tag of ['en-GB', 'en-AU', 'en-IN', 'en-NZ', 'en-CA']) assert.equal(suited(tag), 'en-GB', tag);
  assert.equal(suited('de-AT'), 'de');
  assert.equal(suited('hrx'), 'hrx');
  for (const tag of ['got-Runr', 'yua-Maya', 'th-x-laisue', 'hrx-x-boll']) assert.equal(suited(tag), tag);
  assert.equal(suited('yua-Maya-MX'), 'yua-Maya');
  assert.equal(suited('yua'), 'yua');
  assert.equal(suited('fil'), undefined); // Filipino, not Finnish
  assert.equal(suited('not a tag'), undefined);
});

test('names a language in the language of the page', () => {
  assert.equal(languageName('en', 'th'), 'อังกฤษ');
  assert.equal(languageName('th', 'en'), 'Thai');
  assert.equal(languageName('not a tag', 'en'), undefined);
  assert.equal(languageName('qaa', 'en'), undefined);
});

test('finds a language by its own name, the name readers use, or its code', () => {
  // Hunsrik in German-based spelling may follow
  for (const typed of ['Deutsch', 'german', 'เยอรมัน', 'DE']) assert.equal(codes(typed)[0], 'de', typed);
  assert.deepEqual(codes('turkce'), ['tr']);
  assert.equal(codes('tieng viet')[0], 'vi');
  assert.equal(codes('tieng duc', ['vi'])[0], 'de'); // Tiếng Đức
  assert.deepEqual(codes('فار'), ['fa']);
  assert.deepEqual(codes('เนปาล'), ['ne']);
  assert.deepEqual(codes('pona'), ['tok']);
});

test('the languages of the sources page have a name in scripts whose names Chrome lacks', () => {
  const ours = (code: string, inLang: string) => {
    const language: Language = languages.find((l) => l.code === code)!;
    return language.names?.[inLang];
  };
  for (const page of ['ka', 'ne', 'yue', 'udm'])
    for (const code of ['bci', 'yua', 'udm', 'ti', 'ne', 'te', 'ace', 'sat'])
      if (code !== page) assert.ok(ours(code, page), `${code} in ${page}`);
});

test('puts an exact code, then names that start with the text, first', () => {
  assert.deepEqual(codes('th').slice(0, 2), ['th', 'th-x-laisue']);
  assert.equal(codes('t')[0], 'th');
});

test('an empty search keeps the whole list in order and a wrong one finds nothing', () => {
  assert.deepEqual(
    codes('  '),
    many.map((l) => l.code),
  );
  assert.deepEqual(codes('zzz'), []);
});

test('a 200-entry menu keeps exact, prefix and substring matches stable across searches', () => {
  const list = Array.from({ length: 200 }, (_, n) => ({ code: 'qaa-x-' + n, name: 'Test ' + n }));
  const search = new LanguageSearch(list, ['en', 'en']);
  assert.deepEqual(search.find('QAA-X-198'), [list[198]]);
  assert.deepEqual(search.find('test 19'), [list[19], ...list.slice(190)]);
  assert.deepEqual(search.find(''), list);
  assert.deepEqual(search.find('199'), [list[199]]);
  const thai = new LanguageSearch(languages, ['th']);
  assert.equal(thai.find('องงกริด')[0]?.code, 'en-US');
});
