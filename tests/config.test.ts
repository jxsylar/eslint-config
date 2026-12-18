import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { configs } from '../src/index.ts';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import { complexitySample } from './complexity.js';
import type { Linter } from 'eslint';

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

function linter(extra: Linter.Config[] = [], fix = false) {
  return new ESLint({
    cwd: root,
    overrideConfigFile: true,
    overrideConfig: defineConfig(configs.moderate, extra, {
      files: ['**/*.{ts,tsx,mts,cts}'],
      languageOptions: { parserOptions: { tsconfigRootDir: root } },
    }),
    fix,
  });
}

async function lint(code: string, ext = 'ts', extra: Linter.Config[] = [], fix = false) {
  count += 1;
  const path = join(root, 'src', 'file-' + String(count) + '.' + ext);
  writeFileSync(path, code);
  const results = await linter(extra, fix).lintFiles([path]);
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
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: configs.moderate });
    const config = await eslint.calculateConfigForFile('src/index.ts');
    expect(config?.rules?.['curly']).toEqual([2, 'all']);
    expect(config?.rules?.['react-hooks/rules-of-hooks']).toBeUndefined();
  });

  it('handles browser, Node and CommonJS globals', async () => {
    expect((await lint('export const title = document.title;\n', 'js')).errorCount).toBe(0);
    expect((await lint('export const title = document.title;\n', 'js', [{ languageOptions: { globals: globals.browser } }])).errorCount).toBe(0);
    expect((await lint('export const path = process.cwd();\n', 'js', [{ languageOptions: { globals: globals.node } }])).errorCount).toBe(0);
    expect((await lint('module.exports = process.cwd();\n', 'cjs')).errorCount).toBe(0);
  });

  it('keeps CommonJS diagnostics alongside typed rules in CTS files', async () => {
    const report = await lint("/* exported foo */\nconst foo = 42;\nthis.eval('1');\nvoid Promise.resolve();\n", 'cts');
    const rules = report.messages.map((message) => message.ruleId);
    expect(rules).not.toContain('@typescript-eslint/no-unused-vars');
    expect(rules).toContain('no-eval');
    expect(rules).toContain('@typescript-eslint/no-floating-promises');
  });

  it('ignores generated and consumer-selected paths', async () => {
    expect(await linter().isPathIgnored('dist/a.js')).toBe(true);
    expect(await linter([globalIgnores(['generated/**'])]).isPathIgnored('generated/a.ts')).toBe(true);
  });

  it('reports formats and auto-fixes ordinary style and braces', { timeout: 15_000 }, async () => {
    const original = 'export function run(ready:boolean){\nif(ready)\nconsole.log("ok")\n}\n';
    const report = await lint(original);
    const rules = report.messages.map((m) => m.ruleId);
    expect(rules).toContain('curly');
    expect(rules).toContain('@stylistic/quotes');
    expect(rules).toContain('@stylistic/semi');
    const fixed = await lint(original, 'ts', [], true);
    expect(fixed.errorCount, JSON.stringify(fixed.messages) + (fixed.output ?? '')).toBe(0);
    expect(fixed.output).toContain("console.log('ok');");
    expect(fixed.output).toMatch(/if \(ready\) \{/);
  });

  it('wraps type literals with more than two members without wrapping object values', async () => {
    const unchanged = 'export type Point = { x: number; y: number };\nexport const origin = { x: 0, y: 0, z: 0 };\n';
    const original = unchanged + 'export type Book = { id: string; name: string; cover?: string };\n';
    const report = await lint(original);
    expect(report.messages).toContainEqual(expect.objectContaining({ ruleId: '@stylistic/list-style', severity: 2, line: 3 }));

    const fixed = await lint(original, 'ts', [], true);
    expect(fixed.output).toBe(unchanged + 'export type Book = {\n  id: string;\n  name: string;\n  cover?: string;\n};\n');
    expect(fixed.messages).toEqual([]);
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

  it('applies consumer assertion options only to the selected TypeScript file', async () => {
    const code = 'export const read = (x: unknown) => x as string;\n';
    const files = ['src/legacy.ts', 'src/current.ts'];
    for (const file of files) {
      writeFileSync(join(root, file), code);
    }
    const ruleId = '@typescript-eslint/consistent-type-assertions';
    const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: [
      ...configs.moderate,
      { files: ['src/legacy.ts'], rules: { [ruleId]: ['error', { assertionStyle: 'as' }] } },
    ] });
    const [legacy] = await eslint.lintFiles(['src/legacy.ts']);
    const [current] = await eslint.lintFiles(['src/current.ts']);
    expect(legacy?.messages).toEqual([]);
    expect(current?.messages).toEqual([expect.objectContaining({ ruleId, severity: 2 })]);
  });

  it('accepts an exhaustive switch', async () => {
    const report = await lint("export function f(v: 'a' | 'b') {\n  switch (v) {\n    case 'a':\n      return 1;\n    case 'b':\n      return 2;\n  }\n}\n");
    expect(report.errorCount).toBe(0);
  });
});

describe('runtime safeguards', () => {
  it.each([
    { rule: 'array-callback-return', severity: 2, code: "['a'].map((s) => { s.trim(); });" },
    { rule: 'array-callback-return', severity: 2, code: '[1].filter((n) => { if (n > 0) { return true; } });' },
    { rule: 'array-callback-return', severity: 2, code: '[1].map(() => { return; });' },
    { rule: 'no-eval', severity: 2, code: "eval('42');" },
    { rule: 'no-extend-native', severity: 2, code: 'Array.prototype.last = () => 1;' },
    { rule: 'no-cond-assign', severity: 2, code: 'let done; if ((done = Boolean(Date.now()))) { console.log(done); }' },
    { rule: 'no-promise-executor-return', severity: 1, code: 'export const job = new Promise(() => 42);' },
    { rule: 'guard-for-in', severity: 1, code: 'for (const key in { a: 1 }) { console.log(key); }' },
  ])('reports $rule in JS and TS for $code', async ({ rule, severity, code }) => {
    for (const ext of ['js', 'ts']) {
      const report = await lint(code + '\n', ext);
      expect(report.messages).toContainEqual(expect.objectContaining({ ruleId: rule, severity }));
    }
  });

  it.each([
    ['no-implied-eval', 'no-implied-eval', "setTimeout('run()', 10);"],
    ['no-new-func', 'no-implied-eval', "export const fn = new Function('return 1');"],
    ['no-unused-expressions', 'no-unused-expressions', 'Math.PI === 3;'],
    ['no-throw-literal', 'only-throw-error', "throw 'failed';"],
    ['prefer-promise-reject-errors', 'prefer-promise-reject-errors', "export const job = Promise.reject('failed');"],
  ])('uses %s in JS and only the typed counterpart in TS', async (jsRule, tsRule, code) => {
    for (const ext of ['js', 'ts']) {
      const ruleId = ext === 'js' ? jsRule : '@typescript-eslint/' + tsRule;
      const report = await lint(code + '\n', ext);
      expect(report.messages).toEqual([expect.objectContaining({ ruleId, severity: 2 })]);
    }
  });

  it.each(['js', 'ts'])('accepts explicit returns, guarded iteration and side effects in %s', async (ext) => {
    const report = await lint(`const values = { a: 1 };
for (const key in values) {
  if (Object.hasOwn(values, key)) {
    console.log(key);
  }
}
const seen = new Set();
[1].map((n) => n + 1).forEach((n) => seen.add(n));
export const job = new Promise((resolve) => {
  resolve(42);
});
`, ext);
    expect(report.messages).toEqual([]);
  });

  it('requires rejection handling even when a TS promise is discarded with void', async () => {
    const report = await lint(`void Promise.resolve(1);
void Promise.resolve(2).catch((error: unknown) => {
  console.error(error);
});
`);
    expect(report.messages).toEqual([
      expect.objectContaining({ ruleId: '@typescript-eslint/no-floating-promises', line: 1, severity: 2 }),
    ]);
  });
});

describe('React presets', () => {
  it('omits React-specific checks by default', async () => {
    const config = await linter().calculateConfigForFile('src/App.tsx');
    expect(config?.rules?.['react-hooks/rules-of-hooks']).toBeUndefined();
  });

  it('applies React rules and preserves base rules', async () => {
    for (const ext of ['jsx', 'tsx']) {
      const config = await linter(configs.react).calculateConfigForFile('src/App.' + ext);
      expect(config?.rules?.['react-hooks/rules-of-hooks']?.[0]).toBe(2);
      expect(config?.rules?.['@eslint-react/rules-of-hooks']?.[0]).toBe(0);
      expect(config?.rules?.['@eslint-react/no-missing-key']?.[0]).toBe(2);
      expect(config?.rules?.['curly']).toEqual([2, 'all']);
      expect(config?.rules?.['react-refresh/only-export-components']).toBeUndefined();
    }
  });

  it('catches conditional Hooks and missing keys', async () => {
    const report = await lint("import { useState } from 'react';\nexport function App({ show }: { show: boolean }) {\n  if (show) {\n    useState(0);\n  }\n  return [1, 2].map((n) => <span>{n}</span>);\n}\n", 'tsx', configs.react);
    const rules = report.messages.map((m) => m.ruleId);
    expect(rules).toContain('react-hooks/rules-of-hooks');
    expect(rules).toContain('@eslint-react/no-missing-key');
  });

  it('enables Vite Fast Refresh only on request', async () => {
    const config = await linter(defineConfig(configs.react, configs.vite)).calculateConfigForFile('src/App.tsx');
    expect(config?.rules?.['react-refresh/only-export-components']?.[0]).toBe(2);
    const noVite = await linter(configs.react).calculateConfigForFile('src/App.tsx');
    expect(noVite?.rules?.['react-refresh/only-export-components']).toBeUndefined();
  });

  it('allows consumers to extend Flat Config', async () => {
    const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: [
      ...configs.moderate,
      { files: ['**/*.js'], rules: { 'no-console': 'error' } },
    ] });
    const result = await eslint.lintText("console.log('hello');\n", { filePath: 'src/example.js' });
    expect(result[0]?.messages.some((m) => m.ruleId === 'no-console')).toBe(true);
  });
});

describe('classic cyclomatic complexity', () => {
  it.each([14, 15, 16, 30, 31])('enforces the error threshold at CC %i', async (value) => {
    const report = await lint(complexitySample(value), 'js');
    if (value <= 15) {
      expect(report.errorCount).toBe(0);
      return;
    }
    expect(report.messages).toHaveLength(1);
    expect(report.messages[0]).toMatchObject({ ruleId: 'complexity', severity: 2 });
    expect(report.messages[0]?.message).toContain('complexity of ' + String(value) + '. Maximum allowed is 15.');
  });

  it.each(['js', 'jsx', 'mjs', 'cjs', 'ts', 'tsx', 'mts', 'cts'])('applies to .%s, including React extensions', async (ext) => {
    const options = ext === 'jsx' || ext === 'tsx' ? configs.react : [];
    const config = await linter(options).calculateConfigForFile('src/example.' + ext);
    expect(config?.rules?.complexity).toEqual([2, { max: 15, variant: 'classic' }]);
    const report = await lint(complexitySample(16), ext, options);
    expect(report.messages).toContainEqual(expect.objectContaining({ ruleId: 'complexity', severity: 2 }));
  });

  it.each([
    ['function f() { return 1; }', 1],
    ['function f(x) { if (x > 0) return 1; else if (x < 0) return -1; return 0; }', 3],
    ['function f(x) { for (let i = 0; i < x; i++) x--; while (x > 0) x--; }', 3],
    ['function f(x) { switch (x) { case 1: return 1; case 2: return 2; default: return 0; } }', 3],
    ['function f(x) { try { return x ? 1 : 0; } catch { return -1; } }', 3],
    ['function f(a = {}, b) { return (a?.value?.() ?? b) && (a || b); }', 7],
  ])('counts native branches in %s', async (code, expected) => {
    // 阈值设为 0，使简单函数的原生诊断也能给出实际复杂度。
    const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: {
      rules: { complexity: ['error', { max: 0, variant: 'classic' }] },
    } });
    const [report] = await eslint.lintText(code);
    expect(report?.messages).toHaveLength(1);
    expect(report?.messages[0]?.ruleId).toBe('complexity');
    expect(report?.messages[0]?.message).toContain('complexity of ' + String(expected) + '. Maximum allowed is 0.');
  });
});
