import eslintReact from '@eslint-react/eslint-plugin';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import { reactRefresh } from 'eslint-plugin-react-refresh';
import type { ReactOptions } from '../types.js';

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

export function reactConfig(options: ReactOptions) {
  return defineConfig([
    {
      files: ['**/*.{js,jsx,mjs,cjs}'],
      extends: [eslintReact.configs.recommended],
    },
    {
      files: ['**/*.{ts,tsx,mts,cts}'],
      extends: [eslintReact.configs['recommended-type-checked']],
    },
    {
      files: ['**/*.{js,jsx,mjs,cjs,ts,tsx,mts,cts}'],
      extends: [reactHooks.configs.flat.recommended],
      rules: overlapping,
    },
    ...(options.vite ? [reactRefresh.configs.vite()] : []),
  ]);
}
