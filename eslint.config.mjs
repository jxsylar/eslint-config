import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { configs } from './src/index.ts';

export default defineConfig(
  configs.moderate,
  globalIgnores(['tests/fixtures/**']),
  {
    languageOptions: {
      globals: {
        ...Object.fromEntries(Object.keys(globals.browser).map((name) => [name, 'off'])),
        ...globals.nodeBuiltin,
      },
    },
  },
);
