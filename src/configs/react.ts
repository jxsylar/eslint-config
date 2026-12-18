import eslintReact from '@eslint-react/eslint-plugin';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';

// Prefer the official React implementation for overlapping Hooks/Compiler diagnostics.
const overlapping: Linter.RulesRecord = {
  '@eslint-react/rules-of-hooks': 'off',
  '@eslint-react/exhaustive-deps': 'off',
  '@eslint-react/error-boundaries': 'off',
  '@eslint-react/purity': 'off',
  '@eslint-react/refs': 'off',
  '@eslint-react/set-state-in-effect': 'off',
  '@eslint-react/set-state-in-render': 'off',
  '@eslint-react/static-components': 'off',
  '@eslint-react/unsupported-syntax': 'off',
  'react-hooks/unsupported-syntax': 'error',
  '@eslint-react/use-memo': 'off',
};

export const reactBase = defineConfig({
  name: '@jxsylar/react-base',
  files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
  extends: [eslintReact.configs.recommended, reactHooks.configs.flat.recommended],
  rules: overlapping,
});

// 只追加依赖类型信息的规则，避免再次应用完整预设覆盖消费者的普通规则。
export const reactTypeChecked = defineConfig({
  name: '@jxsylar/react-type-checked',
  files: ['**/*.{ts,tsx,mts,cts}'],
  rules: {
    '@eslint-react/no-leaked-conditional-rendering': 'error',
  },
});

export const vite = defineConfig(reactRefresh.configs.vite());
