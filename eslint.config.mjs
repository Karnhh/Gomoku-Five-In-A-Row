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
      'max-depth': ['error', 3],
      'max-params': ['error', 4],
      'no-else-return': 'error',
      'no-multi-assign': 'error',
      'no-nested-ternary': 'error',
      '@typescript-eslint/no-shadow': 'error',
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

  // what reaches the browser: not the tests, nor the code that spells the texts before the site is built
  {
    files: ['client/src/**/*.{ts,tsx}', 'shared/*.ts', 'ai/game-playing/*.ts'],
    ignores: [
      '**/*.test.ts',
      'client/src/i18n/*/!(numbers).ts',
      'client/src/i18n/{capitals,markup,pointed,rightToLeft,spelledWords,testTexts,textFiles,writeSpellings,woff2}.ts',
    ],
    rules: { 'no-restricted-syntax': ['error', ...NOT_IN_OLDER_BROWSERS] },
  },

  prettier,
);
