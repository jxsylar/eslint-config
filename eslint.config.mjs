import { defineConfig } from './dist/index.js';

export default defineConfig({
  environment: 'node',
  ignores: ['tests/fixtures/**'],
});
