// ESLint configuration for the whole monorepo (flat config).
//
// ESLint checks code quality only. Layout is Prettier's job: eslint-config-prettier,
// applied last, turns off every rule that would disagree with it.

import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

/**
 * The site opens in browsers from Safari 14 on, and the build translates new syntax for them but not new
 * functions. A pattern that looks behind is worse: Safari before 16.4 cannot read the file it is in.
 */
const NOT_IN_OLDER_BROWSERS = [
  {
    selector: 'CallExpression[callee.property.name=/^(at|findLast|findLastIndex|toSorted|toReversed|throwIfAborted)$/]',
    message: 'Safari 14 has no such function. For the last item there is lastOf() in shared/lists.ts.',
  },
  {
    selector: 'MemberExpression[object.name="Object"][property.name=/^(hasOwn|groupBy)$/]',
    message: 'Safari 14 has no such function. A Map needs none.',
  },
  { selector: 'CallExpression[callee.name="structuredClone"]', message: 'Safari 14 has no such function.' },
  {
    selector: ':matches(Literal[raw=/\\(\\?<[=!]/], TemplateElement[value.raw=/\\(\\?<[=!]/])',
    message: 'Safari before 16.4 cannot read a pattern that looks behind.',
  },
];

/** Everywhere: the project writes these things in one way. */
const ONE_WAY = [
  {
    selector: ':matches(PrivateIdentifier, PropertyDefinition > PrivateIdentifier)',
    message: 'Write `private`: for older browsers the build turns names with # into slower code.',
  },
  {
    selector: 'SpreadElement > ObjectExpression, SpreadElement > ArrayExpression[elements.length=0]',
    message: 'Write what is in it without the braces and the dots.',
  },
];

/** Names of one letter that everybody knows: counters, places, the two sides of a comparison, and t() of i18n. */
const SHORT_NAMES = ['a', 'b', 'i', 'j', 'k', 't', 'x', 'y', '_'];

/**
 * What a file gives to others says what it is for, in a comment right above it. Lines that follow each other without a
 * gap may share one.
 */
const describedExports = {
  meta: { type: 'suggestion', schema: [], messages: { missing: 'Say in a comment above it what this is for.' } },
  create({ sourceCode, report }) {
    const isDescribed = (node) => {
      if (sourceCode.getCommentsBefore(node).length > 0) return true;
      const { body } = sourceCode.ast;
      const above = body[body.indexOf(node) - 1];
      return isExport(above) && above.loc.end.line + 1 === node.loc.start.line && isDescribed(above);
    };
    const check = (node) => {
      if (isExport(node) && !isDescribed(node)) report({ node, messageId: 'missing' });
    };
    return { ExportNamedDeclaration: check, ExportDefaultDeclaration: check };
  },
};

/** Not for names that only pass through a file. */
const isExport = (node) => node?.type === 'ExportDefaultDeclaration' || Boolean(node?.declaration);

export default defineConfig(
  globalIgnores(['**/dist/', '**/node_modules/', 'server/public/']),

  // every TypeScript and JavaScript file
  {
    files: ['**/*.{ts,tsx,js,mjs}'],
    extends: [js.configs.recommended, tseslint.configs.recommended],
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: { ...globals.node },
    },
    rules: {
      // Node runs the .ts files directly (--experimental-strip-types), which only works
      // when type-only imports are marked as such.
      // typeof import('./x.json') stays allowed: it names the type of a file without an import line for
      // each, and is the only way to import a type into the declaration of a virtual module.
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { fixStyle: 'separate-type-imports', disallowTypeAnnotations: false },
      ],
      // a leading underscore marks a parameter that is required by a signature but unused
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' },
      ],
      // `x == null` stays allowed: it is the idiomatic test for "null or undefined"
      eqeqeq: ['error', 'always', { null: 'ignore' }],
      'no-var': 'error',
      'one-var': ['error', 'never'],
      'prefer-const': 'error',
      // against the common smells: code that is hard to follow, and names that hide other names
      complexity: ['error', 20],
      'id-length': ['error', { min: 2, properties: 'never', exceptions: SHORT_NAMES }],
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-else-return': 'error',
      'no-multi-assign': 'error',
      'no-nested-ternary': 'error',
      'no-param-reassign': 'error',
      '@typescript-eslint/no-shadow': 'error',
      // one way to write a thing, and nothing that has no effect
      'default-case-last': 'error',
      'no-lonely-if': 'error',
      'no-unneeded-ternary': 'error',
      'no-useless-computed-key': 'error',
      'no-useless-concat': 'error',
      'no-useless-rename': 'error',
      'no-useless-return': 'error',
      'object-shorthand': 'error',
      'prefer-template': 'error',
      // likely mistakes
      'array-callback-return': 'error',
      'no-loop-func': 'error',
      'no-promise-executor-return': 'error',
      'no-return-assign': ['error', 'always'],
      'no-self-compare': 'error',
      'no-sequences': 'error',
      'no-template-curly-in-string': 'error',
      'no-unreachable-loop': 'error',
      radix: 'error',
      'no-restricted-syntax': ['error', ...ONE_WAY],
    },
  },

  // long functions and files, except where the length is only a list: the languages, the fonts, the tests
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['**/*.test.ts', 'browser-tests/', 'client/src/i18n/{catalog,scriptFonts}.ts', 'shared/lineBreaks.ts'],
    rules: {
      'max-lines': ['error', { max: 350, skipBlankLines: true, skipComments: true }],
      'max-lines-per-function': ['error', { max: 80, skipBlankLines: true, skipComments: true }],
    },
  },

  // what one file has for others
  {
    files: ['**/*.{ts,tsx}'],
    ignores: ['**/*.d.ts', '**/*.config.ts'],
    plugins: { gomoku: { rules: { 'described-exports': describedExports } } },
    rules: { 'gomoku/described-exports': 'error' },
  },

  // the browser app
  {
    files: ['client/**/*.{ts,tsx}'],
    languageOptions: { globals: { ...globals.browser } },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      // Hooks and small helpers that live next to the component they belong to. Editing
      // these files reloads the page in development instead of hot-swapping it; no effect
      // on the built site.
      'react-refresh/only-export-components': [
        'warn',
        {
          allowConstantExport: true,
          allowExportNames: ['useLang', 'fmtScore', 'canUseLiveCamera', 'buildFrames'],
        },
      ],
    },
  },

  // what only the types of a program can tell: a promise that nobody waits for would hide its errors
  {
    files: ['**/*.{ts,tsx}'],
    languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
    rules: {
      '@typescript-eslint/no-floating-promises': [
        'error',
        { allowForKnownSafeCalls: [{ from: 'package', name: 'test', package: 'node:test' }] },
      ],
      '@typescript-eslint/no-misused-promises': 'error',
      '@typescript-eslint/await-thenable': 'error',
      '@typescript-eslint/no-unnecessary-type-assertion': 'error',
      '@typescript-eslint/prefer-readonly': 'error',
      '@typescript-eslint/restrict-plus-operands': 'error',
      '@typescript-eslint/return-await': ['error', 'in-try-catch'],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
    },
  },

  // what reaches the browser: not the tests, nor the code that spells the texts before the site is built
  {
    files: ['client/src/**/*.{ts,tsx}', 'shared/*.ts', 'ai/game-playing/*.ts'],
    ignores: [
      '**/*.test.ts',
      'client/src/i18n/*/!(numbers).ts',
      'client/src/i18n/{capitals,markup,pointed,rightToLeft,spelledWords,testTexts,textFiles,writeSpellings,woff2}.ts',
    ],
    rules: { 'no-restricted-syntax': ['error', ...ONE_WAY, ...NOT_IN_OLDER_BROWSERS] },
  },

  prettier,

  // Prettier's set turns this rule off, since it may break a line that has no braces yet. Then they are added.
  { rules: { curly: ['error', 'multi-line', 'consistent'] } },
);
