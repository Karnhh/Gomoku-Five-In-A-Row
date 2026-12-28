// What a language asks of the page stands in catalog.ts, once. A stylesheet with a list of languages of its own is one
// more place to think of with every new language, and the one that gets forgotten.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { keepTogether } from '@gomoku/shared/text';
import { allLanguages, type Language } from './catalog.ts';
import { markPage } from './markPage.ts';
import { textsOf } from './testTexts.ts';

const SRC = new URL('../', import.meta.url);
const languages: readonly Language[] = allLanguages;

/** The selectors of every stylesheet, without comments. */
const selectors = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
  .filter((file) => file.endsWith('.css'))
  .flatMap((file) => {
    const css = readFileSync(new URL(file, SRC), 'utf8').replace(/\/\*[^]*?\*\//g, '');
    return [...css.matchAll(/([^{};]+)\{/g)].map(([, selector]) => ({ file, selector: selector.trim() }));
  });

/** The languages a selector names: `:lang(ka)`, `:lang(ja, yue)`, `[lang='ban-Bali']`, `[lang|='az']`. */
const named = (selector: string): string[] => {
  const lists = [...selector.matchAll(/:lang\(([^)]+)\)|\[lang[|*^$~]?=['"]?([^'"\]]+)/g)];
  return [...new Set(lists.flatMap(([, codes, code]) => (codes ?? code).split(',').map((one) => one.trim())))];
};

test('only the stylesheets of the scripts have lists of languages, and each list stands in one place', () => {
  const lists = selectors
    .map((rule) => ({ ...rule, codes: named(rule.selector) }))
    .filter(({ codes }) => codes.length > 1);
  const elsewhere = lists.filter(({ file }) => !file.startsWith('i18n/'));
  assert.deepEqual(elsewhere, [], 'give these languages a trait in catalog.ts');

  const seen = new Map<string, string>();
  for (const { file, codes } of lists) {
    const list = [...codes].sort().join(' ');
    assert.equal(seen.get(list), undefined, `${file}: "${list}" again. Nest the rules, or use a trait of catalog.ts`);
    seen.set(list, file);
  }
});

test('the stylesheets know every trait, and ask for no other', () => {
  const given = new Set<string>(languages.flatMap(({ traits }) => traits ?? []));
  const asked = new Set(
    selectors.flatMap(({ selector }) =>
      [...selector.matchAll(/\[data-traits~='([^']+)'\]/g)].map(([, trait]) => trait),
    ),
  );
  assert.deepEqual([...asked].sort(), [...given].sort());
});

test('a language whose words are divided by rule has the trait that keeps running text whole', () => {
  for (const { code, traits } of languages) {
    const texts = [...textsOf(code).values()];
    const divided = texts.filter((text) => keepTogether(text, code).includes('\u00ad'));
    // others mark a few long names only
    if (divided.length > texts.length / 10) assert.ok(traits?.includes('divided-words'), code);
  }
});

test('the page carries the language, its direction and its traits, and forgets those of the last one', () => {
  const root = { dataset: {} } as HTMLElement;
  markPage(root, 'pa-Mahj');
  assert.deepEqual({ ...root }, { lang: 'pa-Mahj', dir: 'ltr', dataset: { traits: 'natural-spacing' } });
  markPage(root, 'fa');
  assert.deepEqual({ ...root }, { lang: 'fa', dir: 'rtl', dataset: { traits: '' } });
});
