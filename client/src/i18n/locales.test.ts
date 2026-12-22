// Keeps every language folder in step with the English one and with the code. A failure names the
// language, the file and the key.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import { parse, valueNames } from './format.ts';
import { allLanguages } from './languages.ts';

const src = new URL('../', import.meta.url);
const folders = readdirSync(new URL('locales/', src), { withFileTypes: true })
  .filter((f) => f.isDirectory())
  .map((f) => f.name);

/** All texts of a language as "file.key" → text. */
function texts(lang: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const file of readdirSync(new URL(`locales/${lang}/`, src))) {
    const json: Record<string, string> = JSON.parse(readFileSync(new URL(`locales/${lang}/${file}`, src), 'utf8'));
    for (const [key, text] of Object.entries(json)) out.set(`${file.replace('.json', '')}.${key}`, text);
  }
  return out;
}
const english = texts('en');

/** The plural arguments of a message, each with its options. */
function plurals(message: string): string[][] {
  const found: string[][] = [];
  const visit = (parts: ReturnType<typeof parse>) =>
    parts.forEach((part) => {
      if (typeof part === 'string') return;
      if (part.kind === 'plural') found.push(Object.keys(part.options));
      Object.values(part.options).forEach(visit);
    });
  visit(parse(message));
  return found;
}

test('every folder is a listed language and the other way round', () => {
  assert.deepEqual(folders.sort(), allLanguages.map((l) => l.code).sort());
});

for (const language of allLanguages) {
  const lang = language.code;
  const own = texts(lang);

  test(`${lang}: has only known texts, with the same values as English`, () => {
    for (const [key, text] of own) {
      const source = english.get(key);
      assert.ok(source !== undefined, `${lang} ${key} is not in English`);
      // only punctuation, such as the comma in a list, may have no counterpart
      assert.ok(text.trim() || !/\p{L}/u.test(source), `${lang} ${key} is empty`);
      // a language may leave a value out ("a friend" for 1), but can't use one the code doesn't pass
      const passed = valueNames(source);
      for (const name of valueNames(text)) assert.ok(passed.includes(name), `${lang} ${key} uses unknown {${name}}`);
    }
  });

  test(`${lang}: gives every plural the forms the language needs`, () => {
    const needed = new Intl.PluralRules(lang).resolvedOptions().pluralCategories;
    for (const [key, text] of own)
      for (const options of plurals(text)) {
        const exact = options.filter((o) => o.startsWith('='));
        if (exact.length && options.length === exact.length + 1) continue; // =2 or not: no grammar involved
        for (const form of needed) assert.ok(options.includes(form), `${lang} ${key} has no "${form}" form`);
      }
  });

  test(`${lang}: is complete, or marked as a draft`, (t) => {
    const missing = [...english.keys()].filter((key) => !own.has(key));
    if ('draft' in language) t.diagnostic(`${lang}: ${own.size} of ${english.size} texts translated`);
    else assert.deepEqual(missing, [], `${lang} misses ${missing.length} texts`);
  });
}

test('the code uses every text and passes the values it needs', () => {
  const used = new Set<string>();
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /(?<!\.test)\.tsx?$/.test(f));
  for (const file of files) {
    const code = readFileSync(new URL(file, src), 'utf8');
    const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const visit = (node: ts.Node): void => {
      if (ts.isStringLiteral(node) && english.has(node.text)) used.add(node.text);
      if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 't') {
        const [key, values] = node.arguments;
        const literal = !values || ts.isObjectLiteralExpression(values);
        if (key && ts.isStringLiteral(key) && literal) {
          const passed = values ? values.properties.map((p) => p.name?.getText() ?? '…') : [];
          if (!passed.includes('…'))
            assert.deepEqual(passed.sort(), valueNames(english.get(key.text) ?? ''), `${file}: t('${key.text}')`);
        }
      }
      ts.forEachChild(node, visit);
    };
    visit(ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, kind));
  }
  const unused = [...english.keys()].filter((key) => !used.has(key));
  assert.deepEqual(unused, [], 'texts nothing uses');
});
