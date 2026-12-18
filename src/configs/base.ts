import js from '@eslint/js';
import type { Linter } from 'eslint';
import { defineConfig, globalIgnores } from 'eslint/config';
import assert from 'node:assert/strict';
import stylistic from '@stylistic/eslint-plugin';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const jsFiles = ['**/*.{js,jsx,mjs,cjs}'];
const tsFiles = ['**/*.{ts,tsx,mts,cts}'];
const allCode = [...jsFiles, ...tsFiles];
const nodeFiles = [
  '**/{scripts,tools,server}/**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}',
  // 标记与扩展名之间可以有多段后缀，例如 app.server.test.js。
  '**/*.{server,config}.{,*.}{js,jsx,mjs,cjs,ts,tsx,mts,cts}',
];
const unused: Linter.RuleEntry = [
  'error',
  {
    args: 'after-used',
    argsIgnorePattern: '^_',
    caughtErrors: 'all',
    caughtErrorsIgnorePattern: '^_',
  },
];

export const base = defineConfig([
  globalIgnores(['**/dist/', '**/build/', '**/coverage/', '**/.next/', '**/.nuxt/']),
  {
    files: jsFiles,
    extends: [js.configs.recommended],
    languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
    rules: {
      'no-unused-vars': unused,
      'no-implied-eval': 'error',
      'no-new-func': 'error',
      'no-unused-expressions': 'error',
      'no-throw-literal': 'error',
      'prefer-promise-reject-errors': 'error',
    },
  },
  {
    files: tsFiles,
    extends: [js.configs.recommended, tseslint.configs.recommended],
    rules: {
      '@typescript-eslint/no-unused-vars': unused,
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/no-non-null-assertion': 'error',
    },
  },
  {
    files: ['**/src/**/*.{js,jsx,mjs,ts,tsx,mts}'],
    ignores: nodeFiles,
    languageOptions: { globals: globals.browser },
  },
  {
    files: nodeFiles,
    languageOptions: { globals: globals.nodeBuiltin },
  },
  {
    files: ['**/*.{cjs,cts}'],
    languageOptions: { sourceType: 'commonjs', globals: globals.node },
  },
  {
    files: allCode,
    extends: [
      stylistic.configs.customize({
        indent: 2,
        quotes: 'single',
        semi: true,
        jsx: true,
        arrowParens: true,
        commaDangle: 'always-multiline',
        braceStyle: '1tbs',
      }),
    ],
    rules: {
      '@stylistic/quotes': ['error', 'single', { avoidEscape: true }],
      '@stylistic/jsx-quotes': ['error', 'prefer-double'],
      '@stylistic/linebreak-style': ['error', 'unix'],
      '@stylistic/brace-style': ['error', '1tbs', { allowSingleLine: false }],
      '@stylistic/list-style': ['error', {
        overrides: {
          TSTypeLiteral: { singleLine: { maxItems: 2 } },
        },
      }],
      'complexity': ['error', { max: 15, variant: 'classic' }],
      'curly': ['error', 'all'],
      'eqeqeq': ['error', 'always'],
      'array-callback-return': ['error', { allowImplicit: false, checkForEach: false }],
      'no-cond-assign': ['error', 'always'],
      'no-eval': 'error',
      'no-extend-native': 'error',
      'no-promise-executor-return': 'warn',
      'guard-for-in': 'warn',
      'prefer-const': 'error',
      'no-var': 'error',
    },
  },
]);

// 完整预设会再次设置 sourceType 和普通规则，覆盖 .cts 的 CommonJS 语义及消费者的覆盖项。
const typedRules = tseslint.configs.recommendedTypeCheckedOnly.find(
  (config) => config.name === 'typescript-eslint/recommended-type-checked-only',
)?.rules;
assert(typedRules, 'typescript-eslint 缺少 recommended-type-checked-only 规则');

export const typeChecked = defineConfig({
  name: '@jxsylar/type-checked',
  files: tsFiles,
  languageOptions: {
    parserOptions: { projectService: true },
  },
  rules: {
    ...typedRules,
    '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: false }],
    '@typescript-eslint/switch-exhaustiveness-check': 'error',
    '@typescript-eslint/use-unknown-in-catch-callback-variable': 'error',
  },
});
