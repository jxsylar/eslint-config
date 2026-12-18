import { describe, expect, it } from 'vitest';
import { ESLint } from 'eslint';
import type { Linter } from 'eslint';
import { defineConfig } from 'eslint/config';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import moderate, { configs } from '../src/index.ts';

function consumer(configs: Linter.Config[], fix = false) {
  return new ESLint({ overrideConfigFile: true, overrideConfig: configs, fix });
}

describe('mixed environments', () => {
  const eslint = consumer(configs.moderate);
  it.each([
    'src/scripts/task.js',
    'src/tools/build.mjs',
    'src/app.config.js',
    'src/ui.config.jsx',
    'packages/server/src/index.js',
    'packages/web/src/server/entry.jsx',
    'scripts/src/job.js',
    'src/Rows.server.jsx',
    'src/worker.server.mjs',
    'src/app.server.test.js',
    'src/app.config.dev.mjs',
    'packages/web/src/app.server.test.dev.jsx',
  ])('exposes only Node globals in %s', async (filePath) => {
    const [result] = await eslint.lintText('console.log(process.cwd());\ndocument.title.trim();\n', { filePath });
    expect(result?.messages).toEqual([
      expect.objectContaining({ ruleId: 'no-undef', line: 2, message: "'document' is not defined." }),
    ]);
  });

  it.each(['src/Rows.server.tsx', 'src/ui.config.tsx', 'src/tools/job.ts', 'server/src/entry.mts', 'src/app.config.dev.tsx', 'src/app.server.test.mts'])(
    'keeps browser globals out of %s',
    async (file) => {
      const globals = (await eslint.calculateConfigForFile(file))?.languageOptions.globals;
      expect(globals).toHaveProperty('process');
      expect(globals).not.toHaveProperty('document');
    },
  );

  it.each(['src/app.serverless.test.js', 'src/app.configure.dev.js', 'src/app.server.test/View.jsx'])(
    'does not treat partial markers or directory names as Node files in %s',
    async (file) => {
      const globals = (await eslint.calculateConfigForFile(file))?.languageOptions.globals;
      expect(globals).toHaveProperty('document');
      expect(globals).not.toHaveProperty('process');
    },
  );

  it('preserves browser and CommonJS boundaries', async () => {
    const code = 'document.title.trim();\nconsole.log(process.cwd());\n';
    const [browser] = await eslint.lintText(code, { filePath: 'packages/web/src/serverless/App.jsx' });
    expect(browser?.messages).toEqual([expect.objectContaining({ ruleId: 'no-undef', line: 2 })]);
    const [commonjs] = await eslint.lintText(code + "module.exports = require('node:fs');\n", { filePath: 'src/cli.cjs' });
    expect(commonjs?.messages).toEqual([expect.objectContaining({ ruleId: 'no-undef', line: 1 })]);
  });
});

describe('consumer overrides', () => {
  it('lets the parser resolve a relative allowDefaultProject pattern after changing directories', { timeout: 15_000 }, () => {
    const root = mkdtempSync(join(process.cwd(), '.tmp-test-'));
    try {
      // Worker 线程不能切换工作目录，子进程退出后由测试进程清理临时目录。
      const script = join(import.meta.dirname, 'consumer-cwd.ts');
      const output = execFileSync(process.execPath, [script, root], { encoding: 'utf8', timeout: 15_000 });
      const messages: unknown = JSON.parse(output);
      expect(messages).toEqual([expect.objectContaining({ ruleId: '@typescript-eslint/no-floating-promises' })]);
    } finally {
      rmSync(root, { recursive: true });
    }
  });

  describe('scoped type-aware layers', () => {
    const eslint = consumer(defineConfig(configs.base, configs.reactBase, {
      files: ['src/**'],
      ignores: ['**/*.spec.tsx'],
      extends: [configs.typeChecked, configs.reactTypeChecked],
    }));
    it.each(['tools/job.tsx', 'src/app.spec.tsx'])('keeps syntax and Hooks checks in %s', async (filePath) => {
      const [tool] = await eslint.lintText('export const kind = (x: any) => typeof x;\nvoid Promise.resolve();\n', { filePath });
      expect(tool?.messages.map((m) => m.ruleId)).toEqual(['@typescript-eslint/no-explicit-any']);
      const config = await eslint.calculateConfigForFile(filePath);
      expect(config?.languageOptions.parserOptions).not.toHaveProperty('projectService');
      expect(config?.rules?.['@eslint-react/no-leaked-conditional-rendering']).toBeUndefined();
      expect(config?.rules?.['react-hooks/rules-of-hooks']?.[0]).toBe(2);
    });

    it('enables both type-aware layers for TSX and neither for JSX', async () => {
      const app = await eslint.calculateConfigForFile('src/App.tsx');
      expect(app?.languageOptions.parserOptions).toHaveProperty('projectService', true);
      expect(app?.languageOptions.parserOptions).not.toHaveProperty('tsconfigRootDir');
      expect(app?.rules?.['@typescript-eslint/no-floating-promises']?.[0]).toBe(2);
      expect(app?.rules?.['@eslint-react/no-leaked-conditional-rendering']?.[0]).toBe(2);
      const js = await eslint.calculateConfigForFile('src/App.jsx');
      expect(js?.languageOptions.parserOptions).not.toHaveProperty('projectService');
      expect(js?.rules?.['@eslint-react/no-leaked-conditional-rendering']).toBeUndefined();
    });

    it('preserves CommonJS and earlier core rule overrides when adding typed checks', async () => {
      const scoped = consumer(defineConfig(
        configs.base,
        { rules: { 'no-var': 'off' } },
        { files: ['src/**'], extends: [configs.typeChecked] },
      ));
      const app = await scoped.calculateConfigForFile('src/app.cts');
      expect(app?.rules?.['no-var']?.[0]).toBe(0);
      expect(app?.languageOptions.sourceType).toBe('commonjs');
      expect(app?.rules?.['@typescript-eslint/no-floating-promises']?.[0]).toBe(2);
    });
  });

  it.each(['js', 'jsx', 'ts', 'tsx', 'mts', 'cts', 'mjs', 'cjs'])('composes equivalent presets for .%s', async (ext) => {
    const file = 'src/app.' + ext;
    const combined = consumer(defineConfig(configs.moderate, configs.react));
    const layers = consumer(defineConfig(configs.base, configs.typeChecked, configs.reactBase, configs.reactTypeChecked));
    const defaults = consumer(defineConfig(moderate, configs.react));
    const policy = await combined.calculateConfigForFile(file);
    const sourceType = ext === 'cts' || ext === 'cjs' ? 'commonjs' : 'module';
    expect(policy?.languageOptions.sourceType).toBe(sourceType);
    for (const eslint of [layers, defaults]) {
      const config = await eslint.calculateConfigForFile(file);
      expect(config?.languageOptions.sourceType).toBe(sourceType);
      expect(config?.rules).toEqual(policy?.rules);
      expect(config?.languageOptions.parserOptions).toEqual(policy?.languageOptions.parserOptions);
    }
  });

  it('applies stricter and looser core rules without changing other consumers', async () => {
    const code = `export const missing = (x) => x == null;
let ready;
if ((ready = Boolean(Date.now()))) {
  console.log(ready);
}
for (const k in { a: 1 }) {
  console.log(k);
}
export const pending = new Promise(() => 42);
`;
    const custom = consumer(defineConfig(configs.moderate, {
      rules: {
        'eqeqeq': ['error', 'always', { null: 'ignore' }],
        'no-cond-assign': ['error', 'except-parens'],
        'guard-for-in': 'error',
        'no-promise-executor-return': 'off',
      },
    }));
    const filePath = 'src/check.js';
    const [result] = await custom.lintText(code, { filePath });
    expect(result?.messages).toEqual([expect.objectContaining({ ruleId: 'guard-for-in', severity: 2 })]);
    const [original] = await consumer(configs.moderate).lintText(code, { filePath });
    expect(original?.messages.map((m) => [m.ruleId, m.severity])).toEqual([
      ['eqeqeq', 2],
      ['no-cond-assign', 2],
      ['guard-for-in', 1],
      ['no-promise-executor-return', 1],
    ]);
  });

  it('overrides React Hooks severity', async () => {
    const eslint = consumer(defineConfig(
      configs.moderate,
      configs.react,
      { files: ['**/*.jsx'], rules: { 'react-hooks/exhaustive-deps': 'error' } },
    ));
    const [jsx] = await eslint.lintText(`import { useEffect } from 'react';
export function View({ title }) {
  useEffect(() => {
    document.title = title;
  }, []);
  return null;
}
`, { filePath: 'src/View.jsx' });
    expect(jsx?.messages).toEqual([expect.objectContaining({ ruleId: 'react-hooks/exhaustive-deps', severity: 2 })]);
  });

  it('keeps options when changing severity and scopes later overrides to matching files', async () => {
    const eslint = consumer(defineConfig(
      configs.moderate,
      { rules: { complexity: ['error', { max: 20, variant: 'classic' }] } },
      { files: ['src/**'], rules: { complexity: 'warn' } },
      { files: ['src/legacy.js'], rules: { complexity: 'off' } },
    ));
    const code = 'export function f(x) {\n' + '  if (x) {\n    return 1;\n  }\n'.repeat(20) + '  return 0;\n}\n';
    for (const [filePath, severity] of Object.entries({ 'src/main.js': 1, 'src/legacy.js': 0, 'tools/main.js': 2 })) {
      const config = await eslint.calculateConfigForFile(filePath);
      expect(config?.rules?.complexity).toEqual([severity, { max: 20, variant: 'classic' }]);
      expect(config?.rules?.curly).toEqual([2, 'all']);
      const [result] = await eslint.lintText(code, { filePath });
      expect(result?.messages).toEqual(severity ? [expect.objectContaining({ ruleId: 'complexity', severity })] : []);
    }
  });

  it('uses the consumer quote and semicolon options during autofix', async () => {
    const eslint = consumer([
      ...configs.moderate,
      { rules: { '@stylistic/quotes': ['error', 'double'], '@stylistic/semi': ['error', 'never'] } },
    ], true);
    const [result] = await eslint.lintText("export const name = 'demo';\n", { filePath: 'src/name.js' });
    expect(result?.output).toBe('export const name = "demo"\n');
    expect(result?.messages).toEqual([]);
  });

  it('isolates nested rule options across languages and preset reads', async () => {
    const first = configs.moderate;
    const second = configs.moderate;
    const unused = first.find((entry) => Array.isArray(entry.rules?.['no-unused-vars']))?.rules?.['no-unused-vars'];
    if (!Array.isArray(unused)) {
      throw new Error('Missing no-unused-vars options');
    }
    const options: unknown = unused[1];
    if (!options || typeof options !== 'object') {
      throw new Error('Expected no-unused-vars options');
    }
    Object.assign(options, { args: 'none' });
    const code = 'export function f(value) {\n  return 1;\n}\n';
    const [local] = await consumer(first).lintText(code, { filePath: 'src/a.js' });
    expect(local?.messages).toEqual([]);
    const ts = await consumer(first).calculateConfigForFile('src/a.ts');
    expect(ts?.rules?.['@typescript-eslint/no-unused-vars']).toMatchObject([2, { args: 'after-used' }]);
    for (const preset of [second, configs.moderate]) {
      const [other] = await consumer(preset).lintText(code, { filePath: 'src/a.js' });
      expect(other?.messages).toEqual([expect.objectContaining({ ruleId: 'no-unused-vars' })]);
    }
  });

  it('isolates preset rules and file patterns without duplicating plugins', async () => {
    const a = defineConfig(configs.moderate, configs.react);
    const b = defineConfig(configs.moderate, configs.react);
    const rules = a.find((c) => c.rules?.['react-hooks/rules-of-hooks'])?.rules;
    const files = a.find((c) => c.rules?.complexity)?.files;
    if (!rules || !files) {
      throw new Error('Missing Hooks or complexity rules');
    }
    rules['react-hooks/rules-of-hooks'] = 'off';
    files.splice(0, files.length, 'tools/**/*.js');
    const config = await consumer(b).calculateConfigForFile('src/App.jsx');
    expect(config?.rules?.['react-hooks/rules-of-hooks']).toEqual([2]);
    expect(config?.rules?.complexity).toEqual([2, { max: 15, variant: 'classic' }]);
    const combined = consumer(defineConfig(b, configs.moderate, configs.react));
    expect((await combined.calculateConfigForFile('src/shared.tsx'))?.rules?.['react-hooks/rules-of-hooks']).toEqual([2]);
  });
});
