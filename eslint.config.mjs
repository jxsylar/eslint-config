import { defineConfig } from './src/index.ts';

export default defineConfig({
  environment: 'node',
  ignores: ['tests/fixtures/**'],
});
