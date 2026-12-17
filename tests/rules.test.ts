import { readFileSync } from 'node:fs';
import { ESLint } from 'eslint';
import { expect, it } from 'vitest';
import { defineConfig } from '../src/index.js';

it('documents the unbounded list size as a reusable JavaScript option', async () => {
  const id = '@stylistic/list-style';
  const rules = readFileSync(new URL('../RULES.md', import.meta.url), 'utf8');
  const rows = rules.split('\n').filter((line) => line.startsWith(id + ' '));
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatch(/\bmaxItems"?\s*:\s*Infinity\b/);

  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: defineConfig() });
  const config = await eslint.calculateConfigForFile('src/example.js');
  expect(config?.rules?.[id]).toMatchObject([2, { singleLine: { maxItems: Infinity } }]);
});
