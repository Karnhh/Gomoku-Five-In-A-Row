import assert from 'node:assert/strict';
import { test } from 'node:test';
import { offered } from './catalog.ts';
import { allLanguages, direction, languages, suited } from './languages.ts';
import { LanguageSearch } from './languageSearch.ts';
import { languageNamesFor, namesOf } from './testTexts.ts';

const many = [
  ...languages.filter(({ code }) => !['tr', 'lt', 'tok'].includes(code)),
  { code: 'tr', name: 'Türkçe' },
  { code: 'lt', name: 'Lietuvių' },
  { code: 'tok', name: 'toki pona' },
];
const codes = (typed: string, readers = ['th', 'en']) =>
  new LanguageSearch(many, readers.map(languageNamesFor)).find(typed).map((language) => language.code);

test('every language has a unique valid tag and its own name', () => {
  assert.equal(new Set(allLanguages.map((language) => language.code)).size, allLanguages.length);
  for (const { code, name } of allLanguages) {
    assert.equal(new Intl.Locale(code).toString(), code);
    assert.ok(name.trim());
  }
});

test('a language that is still being translated is offered on the development site only', () => {
  const [first, second, third] = allLanguages.map(({ code, name }) => ({ code, name }));
  const list = [first, { ...second, draft: true }, third];
  assert.deepEqual(offered(list, false), [first, third]);
  assert.deepEqual(offered(list, true), list);
});

test('knows which way a language reads, by its script', () => {
  for (const code of ['fa', 'zgh-Arab', 'ar', 'he', 'ur', 'ur-Aran', 'yi', 'dv', 'pa-Arab', 'az-Arab', 'syr']) {
    assert.equal(direction(code), 'rtl', code);
  }
  for (const code of ['th', 'en', 'de', 'zgh-Tfng', 'zgh-Latn', 'pa-Guru', 'az', 'ja', 'mn-Mong', 'egy']) {
    assert.equal(direction(code), 'ltr', code);
  }
});

test('a browser gets its own kind of English', () => {
  for (const tag of ['en', 'en-US', 'en-us', 'en-PH']) assert.equal(suited(tag), 'en-US', tag);
  for (const tag of ['en-GB', 'en-AU', 'en-IN', 'en-NZ', 'en-CA']) assert.equal(suited(tag), 'en-GB', tag);
  assert.equal(suited('de-AT'), 'de');
  assert.equal(suited('hrx'), 'hrx');
  for (const tag of ['got-Runr', 'yua-Maya', 'th-x-laisue', 'hrx-x-boll', 'sm-x-nomarks']) {
    assert.equal(suited(tag), tag);
  }
  assert.equal(suited('yua-Maya-MX'), 'yua-Maya');
  assert.equal(suited('yua'), 'yua');
  for (const tag of ['zgh', 'zgh-MA']) assert.equal(suited(tag), 'zgh-Tfng', tag);
  assert.equal(suited('zgh-Latn-MA'), 'zgh-Latn');
  for (const tag of ['bm-Nkoo', 'nqo', 'nqo-GN']) assert.equal(suited(tag), 'bm-Nkoo', tag);
  for (const tag of ['bm', 'bm-ML']) assert.equal(suited(tag), 'bm-Latn', tag);
  for (const tag of ['zh-TW', 'zh-HK', 'zh-Hant-MO']) assert.equal(suited(tag), 'zh-TW', tag);
  for (const tag of ['iu', 'iu-CA']) assert.equal(suited(tag), 'iu-Cans', tag);
  assert.equal(suited('iu-Latn-CA'), 'iu-Latn');
  // who asks for a language gets it in its usual script, and in another one only by its name; Gothic has one of its own
  for (const tag of ['zh', 'id', 'sw', 'mr', 'sa', 'mai', 'bn', 'gu', 'mk', 'ky', 'fa', 'el']) {
    assert.equal(suited(`${tag}-${new Intl.Locale(tag).maximize().region}`), tag === 'zh' ? 'zh-CN' : tag, tag);
  }
  for (const tag of [
    'zh-Bopo',
    'id-Arab',
    'sw-Arab',
    'mr-Modi',
    'su-Java',
    'sa-Gran',
    'bn-Sylo',
    'en-Dsrt',
    'fa-Mani',
  ]) {
    assert.equal(suited(tag), tag);
  }
  assert.equal(suited('got'), 'got-Goth');
  for (const [tag, code] of [
    ['ar-EG', 'ar'],
    ['ar-Latn-EG', 'ar-Latn'],
    ['bo-CN', 'bo'],
    ['dz-BT', 'dz'],
    ['nl-BE', 'nl'],
    ['zh', 'zh-CN'],
    ['zh-Hans-SG', 'zh-CN'],
    ['zh-SG', 'zh-CN'],
    ['es-MX', 'es'],
    ['pt', 'pt-BR'],
    ['pt-PT', 'pt-BR'],
    ['in', 'id'], // as old Android phones say
    ['sw-KE', 'sw'],
    ['nb-NO', 'no'],
    ['no-NO', 'no'],
    ['nn-NO', 'no'], // who reads Nynorsk reads Bokmål too
    ['ndc', 'ndc-ZW'],
    ['ndc-MZ', 'ndc-ZW'],
    ['quz-PE', 'qu'],
    ['qu-BO', 'qu'],
    ['gu-IN', 'gu'],
    ['be-BY', 'be'],
  ]) {
    assert.equal(suited(tag), code, tag);
  }
  assert.equal(suited('fil'), undefined); // Filipino, not Finnish
  assert.equal(suited('not a tag'), undefined);
});

test('names a language in the language of the page', () => {
  const [thai, english] = ['th', 'en-AU'].map(languageNamesFor);
  assert.equal(thai.of('en'), 'อังกฤษ');
  assert.equal(english.of('th'), 'Thai');
  assert.equal(thai.of('fur'), 'ฟรูลี'); // from its own folder
  assert.equal(english.of('fur'), 'Friulian'); // from the catalog
  assert.equal(languageNamesFor('fur').of('ja'), new Intl.DisplayNames('fur', { type: 'language' }).of('ja'));
  assert.equal(english.of('not a tag'), undefined);
  assert.equal(english.of('qaa'), undefined);
  assert.equal(languageNamesFor('not a tag').of('th'), undefined);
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
  for (const page of ['ka', 'ne', 'yue', 'udm']) {
    for (const code of [
      'bci',
      'yua',
      'udm',
      'ti',
      'ne',
      'te',
      'tcy',
      'ace',
      'sat',
      'cy',
      'it',
      'sm',
      'zgh-Tfng',
      'ur',
      'tn',
    ]) {
      if (code !== page) assert.ok(namesOf(page).has(code), `${code} in ${page}`);
    }
  }
});

test('names.json holds names of listed languages, and leaves the English ones to catalog.ts', () => {
  const listed = new Set<string>(allLanguages.map((language) => language.code));
  for (const { code } of allLanguages) {
    for (const [named, name] of namesOf(code)) {
      assert.ok(listed.has(named), `${code}/names.json names ${named}, which is not in catalog.ts`);
      assert.ok(name.trim(), `${code}/names.json has no name for ${named}`);
      if (/^en-(?:US|GB)$/.test(code)) assert.fail('English names belong in catalog.ts');
    }
  }
});

test('puts an exact code, then names that start with the text, first', () => {
  assert.deepEqual(codes('th').slice(0, 2), ['th', 'th-x-laisue']);
  assert.equal(codes('t')[0], 'th');
});

test('a code finds the language in all its scripts and spellings', () => {
  assert.deepEqual(codes('zgh'), ['zgh-Tfng', 'zgh-Latn', 'zgh-Arab']);
  assert.deepEqual(codes('SM').slice(0, 2), ['sm', 'sm-x-nomarks']);
});

test('an empty search keeps the whole list in order and a wrong one finds nothing', () => {
  assert.deepEqual(
    codes('  '),
    many.map((language) => language.code),
  );
  assert.deepEqual(codes('zzz'), []);
});

test('a 200-entry menu keeps exact, prefix and substring matches stable across searches', () => {
  const list = Array.from({ length: 200 }, (_, i) => ({ code: `qaa-x-${i}`, name: `Test ${i}` }));
  const search = new LanguageSearch(list, ['en', 'en'].map(languageNamesFor));
  assert.deepEqual(search.find('QAA-X-198'), [list[198]]);
  assert.deepEqual(search.find('test 19'), [list[19], ...list.slice(190)]);
  assert.deepEqual(search.find(''), list);
  assert.deepEqual(search.find('199'), [list[199]]);
  const thai = new LanguageSearch(languages, [languageNamesFor('th')]);
  assert.equal(thai.find('องงกริด')[0]?.code, 'en-US');
});
