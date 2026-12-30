// How the code uses the texts of locales/: all of them, whole, and with the values they need.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import ts from 'typescript';
import { valueNames } from './messageParser.ts';
import { textsOf } from './testTexts.ts';

const src = new URL('../', import.meta.url);
const english = textsOf('en-US');

const callee = (node: ts.Node) =>
  ts.isCallExpression(node) && ts.isIdentifier(node.expression) ? node.expression.text : undefined;

/** <b>{t('a')}</b> {t('b')}: a sentence in pieces, whose words no language can put in another order. */
function splitSentence(node: ts.Node): boolean {
  if (!ts.isJsxElement(node) && !ts.isJsxFragment(node)) return false;
  const parts = node.children.filter((child) => {
    const inner = ts.isJsxExpression(child) ? child.expression : undefined;
    return !(ts.isJsxText(child) ? !child.text.trim() : inner && ts.isStringLiteral(inner) && !inner.text.trim());
  });
  const text = (child?: ts.Node) =>
    !!child &&
    ts.isJsxExpression(child) &&
    !!child.expression &&
    ['t', 'rich'].includes(callee(child.expression) ?? '');
  const inline = (child: ts.Node) => {
    if (ts.isJsxSelfClosingElement(child)) return child.tagName.getText() === 'U';
    if (!ts.isJsxElement(child) || !/^(b|i|strong|em)$/.test(child.openingElement.tagName.getText())) return false;
    return child.children.some((inner) => text(inner) || (ts.isJsxText(inner) && /\p{L}/u.test(inner.text)));
  };
  return parts.some((child, i) => inline(child) && (text(parts[i - 1]) || text(parts[i + 1])));
}

/** Names and terms that stay the same in every language. */
const NAMES = /^(Gomoku|MAX|MIN|Eval|EV|O\(bm|Tic-Tac-Toe|Google Gemini|TypeScript|Express · Vercel)$/;

/** A word typed between the tags of a page. Code and the list of sources are not translated. */
function untranslated(node: ts.Node): boolean {
  if (!ts.isJsxText(node) || !/\p{L}{2}/u.test(node.text)) return false;
  const inCode = ts.isJsxElement(node.parent) && node.parent.openingElement.tagName.getText() === 'code';
  return !inCode && !NAMES.test(node.text.replace(/^[\s()·]+|[\s()·]+$/g, ''));
}

/** The values that a call passes, or undefined if the code puts them together elsewhere. */
function valuesPassed(values: ts.Expression | undefined): string[] | undefined {
  if (!values) return [];
  if (!ts.isObjectLiteralExpression(values)) return undefined;
  const names = values.properties.map((property) => property.name?.getText());
  return names.every((name) => name !== undefined) ? names.sort() : undefined; // not {...more}
}

/** t('key', { values }) and rich('key', { values }) */
function checkCall(call: ts.CallExpression, file: string): void {
  const [key, values] = call.arguments;
  if (!key || !ts.isStringLiteral(key)) return;
  const message = english.get(key.text) ?? '';
  assert.ok(
    !message.includes('<b>') || callee(call) === 'rich',
    `${file}: ${key.getText()} has bold words, so it needs rich()`,
  );
  const passed = valuesPassed(values);
  if (passed) assert.deepEqual(passed, valueNames(message), `${file}: t('${key.text}')`);
}

/** Every part of the code of a file, from the outside in. */
function* partsOf(node: ts.Node): Generator<ts.Node> {
  yield node;
  for (const child of childrenOf(node)) yield* partsOf(child);
}

function childrenOf(node: ts.Node): ts.Node[] {
  const children: ts.Node[] = [];
  ts.forEachChild(node, (child) => void children.push(child));
  return children;
}

const codeFiles = readdirSync(src, { recursive: true, encoding: 'utf8' }).filter((name) =>
  /(?<!\.test)\.tsx?$/.test(name),
);

test('the code uses every text, whole, and passes the values it needs', () => {
  const used = new Set<string>();
  for (const file of codeFiles) {
    const code = readFileSync(new URL(file, src), 'utf8');
    const kind = file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS;
    for (const node of partsOf(ts.createSourceFile(file, code, ts.ScriptTarget.Latest, true, kind))) {
      if (ts.isStringLiteral(node) && english.has(node.text)) used.add(node.text);
      if (file !== 'pages/References.tsx') {
        assert.ok(!untranslated(node), `${file}: move to the language files: ${node.getText().trim()}`);
      }
      assert.ok(!splitSentence(node), `${file}: use one text and rich() for\n${node.getText()}`);
      if (ts.isCallExpression(node) && ['t', 'rich'].includes(callee(node) ?? '')) checkCall(node, file);
    }
  }
  const unused = [...english.keys()].filter((key) => !used.has(key));
  assert.deepEqual(unused, [], 'texts nothing uses');
});
