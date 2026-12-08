import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { defineConfig } from '../src/index.js';
import type { ConfigOptions } from '../src/index.js';

let root = '';
let count = 0;

beforeAll(() => {
  root = mkdtempSync(join(process.cwd(), '.tmp-test-'));
  mkdirSync(join(root, 'src'));
  writeFileSync(join(root, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { strict: true, jsx: 'react-jsx', target: 'ES2022', module: 'NodeNext', moduleResolution: 'NodeNext', skipLibCheck: true },
    include: ['src/**/*'],
  }));
  writeFileSync(join(root, 'package.json'), '{"type":"module"}');
});

afterAll(() => {
  rmSync(root, { recursive: true, force: true });
});

function linter(options: ConfigOptions = {}, fix = false) {
  return new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: defineConfig({ rootDir: root, ...options }),
    fix,
  });
}

async function lint(code: string, ext = 'ts', options: ConfigOptions = {}, fix = false) {
  count += 1;
  const path = join(root, 'src', 'file-' + String(count) + '.' + ext);
  writeFileSync(path, code);
  const results = await linter(options, fix).lintFiles([path]);
  const result = results[0];
  if (!result) {
    throw new Error('Missing lint result');
  }
  if (result.fatalErrorCount > 0) {
    throw new Error(JSON.stringify(result.messages));
  }
  return result;
}

describe('base policy', () => {
  it('loads a flat config for the caller by default', async () => {
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: defineConfig() });
    const config = await eslint.calculateConfigForFile('src/index.ts');
    expect(config?.rules?.['curly']).toEqual([2, 'all']);
    expect(config?.rules?.['react-hooks/rules-of-hooks']).toBeUndefined();
  });

  it('handles browser, Node and CommonJS globals', async () => {
    expect((await lint('export const title = document.title;\n', 'js')).errorCount).toBe(0);
    expect((await lint('export const title = document.title;\n', 'js', { environment: 'browser' })).errorCount).toBe(0);
    expect((await lint('export const path = process.cwd();\n', 'js', { environment: 'node' })).errorCount).toBe(0);
    expect((await lint('module.exports = process.cwd();\n', 'cjs')).errorCount).toBe(0);
  });

  it('ignores generated and consumer-selected paths', async () => {
    expect(await linter().isPathIgnored('dist/a.js')).toBe(true);
    expect(await linter({ ignores: ['generated/**'] }).isPathIgnored('generated/a.ts')).toBe(true);
  });

  it('reports formats and auto-fixes ordinary style and braces', async () => {
    const original = 'export function run(ready:boolean){\nif(ready)\nconsole.log("ok")\n}\n';
    const report = await lint(original);
    const rules = report.messages.map((m) => m.ruleId);
    expect(rules).toContain('curly');
    expect(rules).toContain('@stylistic/quotes');
    expect(rules).toContain('@stylistic/semi');
    const fixed = await lint(original, 'ts', {}, true);
    expect(fixed.errorCount, JSON.stringify(fixed.messages) + (fixed.output ?? '')).toBe(0);
    expect(fixed.output).toContain("console.log('ok');");
    expect(fixed.output).toMatch(/if \(ready\) \{/);
  });

  it.each(['==', '!='])('rejects %s null in JS and TS', async (op) => {
    for (const ext of ['js', 'ts']) {
      const param = ext === 'ts' ? 'value: unknown' : 'value';
      const report = await lint('export const missing = (' + param + ') => value ' + op + ' null;\n', ext);
      expect(report.messages.some((m) => m.ruleId === 'eqeqeq' && m.severity === 2)).toBe(true);
    }
  });

  it('rejects unused locals and allows underscore parameters', async () => {
    const report = await lint('export function f(_unused: string) {\n  const unused = 1;\n}\n');
    expect(report.messages.filter((m) => m.ruleId === '@typescript-eslint/no-unused-vars')).toHaveLength(1);
  });

  it.each([
    ['export const f = (v: any) => typeof v === "string";', 'no-explicit-any'],
    ['export const f = (v: unknown) => v as string;', 'consistent-type-assertions'],
    ['export const f = (v?: string) => v!.trim();', 'no-non-null-assertion'],
    ['export function f(v: "a" | "b") { switch (v) {case "a": return 1; default: return 0;} }', 'switch-exhaustiveness-check'],
    ['export function f() { Promise.resolve(); }', 'no-floating-promises'],
    ['export function f() { return Promise.reject(new Error()).catch(e => { console.error(e); }); }', 'use-unknown-in-catch-callback-variable'],
  ])('reports typed rule %s', async (code, rule) => {
    const report = await lint(code + '\n');
    expect(report.messages.some((m) => m.ruleId === '@typescript-eslint/' + rule && m.severity === 2)).toBe(true);
  });

  it('accepts unknown narrowing, as const and satisfies', async () => {
    const report = await lint("export const f = (v: unknown) => typeof v === 'string' ? v.trim() : '';\nexport const state = { ready: true } as const satisfies { ready: boolean };\n");
    expect(report.errorCount).toBe(0);
  });

  it('accepts an exhaustive switch', async () => {
    const report = await lint("export function f(v: 'a' | 'b') {\n  switch (v) {\n    case 'a':\n      return 1;\n    case 'b':\n      return 2;\n  }\n}\n");
    expect(report.errorCount).toBe(0);
  });
});

describe('React options', () => {
  it('disables React-specific checks explicitly and by default', async () => {
    const config = await linter({ react: false }).calculateConfigForFile('src/App.tsx');
    expect(config?.rules?.['react-hooks/rules-of-hooks']).toBeUndefined();
  });

  it('applies React rules and preserves base rules', async () => {
    for (const ext of ['jsx', 'tsx']) {
      const config = await linter({ react: true }).calculateConfigForFile('src/App.' + ext);
      expect(config?.rules?.['react-hooks/rules-of-hooks']?.[0]).toBe(2);
      expect(config?.rules?.['@eslint-react/rules-of-hooks']?.[0]).toBe(0);
      expect(config?.rules?.['@eslint-react/no-missing-key']?.[0]).toBe(2);
      expect(config?.rules?.['curly']).toEqual([2, 'all']);
      expect(config?.rules?.['react-refresh/only-export-components']).toBeUndefined();
    }
  });

  it('catches conditional Hooks and missing keys', async () => {
    const report = await lint("import { useState } from 'react';\nexport function App({ show }: { show: boolean }) {\n  if (show) {\n    useState(0);\n  }\n  return [1, 2].map((n) => <span>{n}</span>);\n}\n", 'tsx', { react: true });
    const rules = report.messages.map((m) => m.ruleId);
    expect(rules).toContain('react-hooks/rules-of-hooks');
    expect(rules).toContain('@eslint-react/no-missing-key');
  });

  it('enables Vite Fast Refresh only on request', async () => {
    const config = await linter({ react: { vite: true } }).calculateConfigForFile('src/App.tsx');
    expect(config?.rules?.['react-refresh/only-export-components']?.[0]).toBe(2);
    const noVite = await linter({ react: { vite: false } }).calculateConfigForFile('src/App.tsx');
    expect(noVite?.rules?.['react-refresh/only-export-components']).toBeUndefined();
  });

  it('allows consumers to extend Flat Config', async () => {
    const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: [
      ...defineConfig({ rootDir: root }),
      { files: ['**/*.js'], rules: { 'no-console': 'error' } },
    ] });
    const result = await eslint.lintText("console.log('hello');\n", { filePath: 'src/example.js' });
    expect(result[0]?.messages.some((m) => m.ruleId === 'no-console')).toBe(true);
  });
});
