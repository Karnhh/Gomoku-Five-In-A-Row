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

  prettier,
);
