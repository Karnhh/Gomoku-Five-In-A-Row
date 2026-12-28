// Keeps every language folder in step with the English one and with the code. A failure names the
// language, the file and the key.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import { OWN_NUMBERS } from './format.ts';
import { parse, valueNames } from './messageParser.ts';
import { folderOf } from './catalog.ts';
import { allLanguages, numberLocales, pluralLocales, type Language } from './languages.ts';
import { textsOf } from './testTexts.ts';

const src = new URL('../', import.meta.url);
const folders = readdirSync(new URL('locales/', src), { withFileTypes: true })
  .filter((f) => f.isDirectory())
  .map((f) => f.name);

const english = textsOf('en-US');
const englishValues = new Map([...english].map(([key, text]) => [key, valueNames(text)]));

/** The plural arguments of a message, each with its options. */
function plurals(message: string): string[][] {
  const found: string[][] = [];
  const visit = (parts: ReturnType<typeof parse>): void =>
    parts.forEach((part) => {
      if (typeof part === 'string') return;
      if (part.kind === 'bold') return visit(part.parts);
      if (part.kind === 'value') return;
      if (part.kind === 'plural') found.push(Object.keys(part.options));
      Object.values(part.options).forEach(visit);
    });
  visit(parse(message));
  return found;
}

/** A text as it looks on a button: no marks for bold words or line breaks, no arrows or spaces around it. */
const label = (text: string) => text.replace(/<[^>]+>|[\u00ad\u200b]/g, '').replace(/^[\s←→×☰…]+|[\s←→×☰…]+$/g, '');

/** What a text has between quotation marks, whichever a language uses. Swedish has the same ones on both sides. */
const quoted = (text: string) =>
  [...text.matchAll(/[“”„«「]([^“”„«»「」]+)[“”»」]/g)].map(([, inside]) => label(inside).replace(/[.,]$/, ''));

const labelKeys = new Map<string, string[]>();
for (const [key, text] of english) {
  const name = label(text).toLowerCase();
  const keys = labelKeys.get(name) ?? [];
  keys.push(key);
  labelKeys.set(name, keys);
}

/** The buttons, tabs and headings an English text names: for each, the keys of the texts it may be. */
const named = new Map(
  [...english].map(([key, text]) => [
    key,
    quoted(text)
      .map((name) => labelKeys.get(name.toLowerCase()) ?? [])
      .filter((keys) => keys.length > 0),
  ]),
);

test('every folder is a listed language and the other way round', () => {
  assert.deepEqual(folders.sort(), [...new Set(allLanguages.map(folderOf))].sort());
});

for (const language of allLanguages) {
  const { code: lang, draft }: Language = language;
  const own = textsOf(lang);

  test(`${lang}: every letter with a mark is one character where Unicode has it`, () => {
    for (const [key, text] of own) assert.equal(text, text.normalize('NFC'), `${lang} ${key}`);
  });

  test(`${lang}: no sign stands behind a zero-width non-joiner, where Safari draws a dotted circle`, () => {
    for (const [key, text] of own) assert.doesNotMatch(text, /\u200c\p{M}/u, `${lang} ${key}`);
  });

  test(`${lang}: has only known texts, with the same values as English`, () => {
    for (const [key, text] of own) {
      const source = english.get(key);
      assert.ok(source !== undefined, `${lang} ${key} is not in English`);
      // only punctuation, such as the comma in a list, may have no counterpart
      assert.ok(text.trim() || !/\p{L}/u.test(source), `${lang} ${key} is empty`);
      // a language may leave a value out ("a friend" for 1), but can't use one the code doesn't pass
      const passed = englishValues.get(key)!;
      for (const name of valueNames(text)) assert.ok(passed.includes(name), `${lang} ${key} uses unknown {${name}}`);
      assert.equal(text.includes('<b>'), source.includes('<b>'), `${lang} ${key}: bold in one language only`);
    }
  });

  test(`${lang}: a text that another one follows ends in a space`, () => {
    if (lang === 'ja') return; // no spaces between words
    for (const [key, text] of own)
      assert.ok(!english.get(key)?.endsWith(' ') || text.endsWith(' '), `${lang} ${key} needs a space at its end`);
  });

  test(`${lang}: no ending stands behind a player whose color follows in brackets`, () => {
    // "1. jokalaria (Beltza)ren zain" is wrong in Latin letters; Japanese and Nepali do write it so
    for (const key of ['toMove', 'waitingFor', 'winnerAndReason'])
      assert.doesNotMatch(own.get(`multiplayer.${key}`)?.normalize('NFKC') ?? '', /\{player\}\p{Script=Latin}/u, key);
  });

  test(`${lang}: the manual calls the player-number option what the game calls it`, () => {
    const option = own.get('multiplayer.playerNumbersOnStones');
    const description = own.get('manual.showsEachStonesPlayerNumber');
    if (draft && (!option || !description)) return;
    assert.ok(option && description?.startsWith(`<b>${option}</b>`));
  });

  test(`${lang}: a text that names a button in quotation marks uses its label`, () => {
    for (const [key, text] of own) {
      assert.doesNotMatch(text.replace(/'[{}]'/g, ''), /["']/, `${lang} ${key}: straight quotation marks`);
      const names = quoted(text);
      for (const keys of named.get(key) ?? []) {
        // the last letter may change: Georgian declines the name
        const labels = keys.flatMap((k) => (own.has(k) ? [label(own.get(k)!)] : []));
        if (draft && labels.length < keys.length) continue;
        assert.ok(
          labels.some((l) => names.some((name) => name.startsWith(l.length > 3 ? l.slice(0, -1) : l))),
          `${lang} ${key} does not name “${labels[0]}”`,
        );
      }
    }
  });

  test(`${lang}: camera names use a pipe between words for lens detection`, () => {
    const sides = own.get('photo.cameraSideWords');
    if (draft && !sides) return;
    const words = sides?.split('|') ?? [];
    const validWord = (word: string) => /\p{L}/u.test(word) && /^[\p{L}\p{M}\p{N}\p{Cf} ’'-]+$/u.test(word);
    assert.ok(words.length >= 2 && words.every(validWord), `${lang} photo.cameraSideWords needs | between words`);
  });

  test(`${lang}: has rules for numbers and plurals, its own or borrowed ones`, () => {
    if (lang in OWN_NUMBERS) return;
    const known = (kind: { supportedLocalesOf(tags: string[]): string[] }, tags: string[]) =>
      kind.supportedLocalesOf(tags.filter((tag) => tag !== 'en' || lang.startsWith('en'))).length > 0;
    assert.ok(known(Intl.NumberFormat, numberLocales(lang)), `${lang} needs numbersLike in catalog.ts`);
    assert.ok(known(Intl.PluralRules, pluralLocales(lang)), `${lang} needs pluralsLike in catalog.ts`);
  });

  test(`${lang}: gives every plural the forms the language needs`, () => {
    const needed = new Intl.PluralRules(pluralLocales(lang)).resolvedOptions().pluralCategories;
    for (const [key, text] of own)
      for (const options of plurals(text)) {
        const exact = options.filter((o) => o.startsWith('='));
        if (exact.length && options.length === exact.length + 1) continue; // =2 or not: no grammar involved
        for (const form of needed) assert.ok(options.includes(form), `${lang} ${key} has no "${form}" form`);
      }
  });

  test(`${lang}: is complete, or marked as a draft`, (t) => {
    const missing = [...english.keys()].filter((key) => !own.has(key));
    if (draft) t.diagnostic(`${lang}: ${own.size} of ${english.size} texts translated`);
    else assert.deepEqual(missing, [], `${lang} misses ${missing.length} texts`);
  });
}

test('American and British English say the same', () => {
  const american: Record<string, string> = {
    colour: 'color',
    analys: 'analyz', // analyse, analysing; not analysis
    centre: 'center',
    licence: 'license',
    specialised: 'specialized',
    draughts: 'checkers',
    autumn: 'fall',
    'noughts and crosses on 3×3': 'tic-tac-toe on 3×3',
    'noughts and crosses': 'tic-tac-toe',
    'game tree of tic-tac-toe': 'tic-tac-toe game tree',
  };
  const spelling = (text: string) =>
    Object.entries(american).reduce((s, [gb, us]) => s.replace(new RegExp(`${gb}(?!is)`, 'g'), us), text.toLowerCase());
  for (const [key, text] of textsOf('en-GB')) {
    assert.equal(spelling(text), english.get(key)?.toLowerCase(), key);
    assert.doesNotMatch(text.replace(/\{\w+/g, ''), /\b(color|center|analyz|gray|favor|behavior)/i, `en-GB ${key}`);
  }
});

const callee = (node: ts.Node) =>
  ts.isCallExpression(node) && ts.isIdentifier(node.expression) ? node.expression.text : undefined;

/** <b>{t('a')}</b> {t('b')}: a sentence in pieces, whose words no language can put in another order. */
function splitSentence(node: ts.Node): boolean {
  if (!ts.isJsxElement(node) && !ts.isJsxFragment(node)) return false;
  const parts = node.children.filter((c) => {
    const inner = ts.isJsxExpression(c) ? c.expression : undefined;
    return !(ts.isJsxText(c) ? !c.text.trim() : inner && ts.isStringLiteral(inner) && !inner.text.trim());
  });
  const text = (c?: ts.Node) =>
    !!c && ts.isJsxExpression(c) && !!c.expression && ['t', 'rich'].includes(callee(c.expression) ?? '');
  const inline = (c: ts.Node) => {
    if (ts.isJsxSelfClosingElement(c)) return c.tagName.getText() === 'U';
    if (!ts.isJsxElement(c) || !/^(b|i|strong|em)$/.test(c.openingElement.tagName.getText())) return false;
    return c.children.some((inner) => text(inner) || (ts.isJsxText(inner) && /\p{L}/u.test(inner.text)));
  };
  return parts.some((c, i) => inline(c) && (text(parts[i - 1]) || text(parts[i + 1])));
}

/** Names and terms that stay the same in every language. */
const NAMES = /^(Gomoku|MAX|MIN|Eval|EV|O\(bm|Tic-Tac-Toe|Google Gemini|TypeScript|Express · Vercel)$/;

/** A word typed between the tags of a page. Code and the list of sources are not translated. */
function untranslated(node: ts.Node): boolean {
  if (!ts.isJsxText(node) || !/\p{L}{2}/u.test(node.text)) return false;
  const inCode = ts.isJsxElement(node.parent) && node.parent.openingElement.tagName.getText() === 'code';
  return !inCode && !NAMES.test(node.text.replace(/^[\s()·]+|[\s()·]+$/g, ''));
}

test('the code uses every text, whole, and passes the values it needs', () => {
  const used = new Set<string>();
  const files = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((f) => /(?<!\.test)\.tsx?$/.test(f));
  for (const file of files) {
    const code = readFileSync(new URL(file, src), 'utf8');
    const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    const visit = (node: ts.Node): void => {
      if (ts.isStringLiteral(node) && english.has(node.text)) used.add(node.text);
      if (file !== 'pages/References.tsx')
        assert.ok(!untranslated(node), `${file}: move to the language files: ${node.getText().trim()}`);
      assert.ok(!splitSentence(node), `${file}: use one text and rich() for\n${node.getText()}`);
      if (ts.isCallExpression(node) && ['t', 'rich'].includes(callee(node) ?? '')) {
        const [key, values] = node.arguments;
        const bold = ts.isStringLiteral(key) && english.get(key.text)?.includes('<b>');
        assert.ok(!bold || callee(node) === 'rich', `${file}: ${key.getText()} has bold words, so it needs rich()`);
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
