import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import eslintPackage from 'eslint/package.json' with { type: 'json' };
import typescriptPackage from 'typescript/package.json' with { type: 'json' };
import { complexitySample } from '../tests/complexity.ts';

const { positionals: [tarball, ...extra], values } = parseArgs({
  allowPositionals: true,
  options: { npm: { type: 'boolean' }, minimum: { type: 'boolean' }, ts7: { type: 'boolean' } },
});
assert(tarball && !extra.length && !(values.minimum && values.ts7), 'Usage: node scripts/test-tarball.mjs <package.tgz> [--npm] [--minimum | --ts7]');
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const manager = values.npm ? 'npm' : 'pnpm';
const minimum = values.minimum;
const eslint = minimum ? '10.0.0' : eslintPackage.version;
const typescript = minimum ? '5.9.3' : values.ts7 ? '7.0.2' : typescriptPackage.version;
if (minimum) {
  assert.equal(process.version, 'v24.0.0', 'Run --minimum with Node.js 24.0.0');
}

const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'eslint-config-consumer-')));
const packageDir = join(cwd, 'node_modules', manifest.name);
const isolationCheck = fileURLToPath(new URL('./check-isolation.mjs', import.meta.url));

function verifyIsolation(pkg) {
  assert.equal(pkg.peerDependencies.typescript, undefined);
  assert.equal(pkg.dependencies.typescript, manifest.dependencies.typescript);
  assert.deepEqual(pkg.bundleDependencies.toSorted(), ['@eslint-react/eslint-plugin', 'typescript', 'typescript-eslint']);
  execFileSync(process.execPath, [isolationCheck, typescript], { cwd, stdio: 'inherit' });
}

function verifyPackage() {
  const pkg = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, manifest.name);
  assert.equal(pkg.version, manifest.version);
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.publishConfig.access, 'public');
  assert.equal(pkg.publishConfig.registry, 'https://registry.npmjs.org/');
  verifyIsolation(pkg);
  assert(pkg.peerDependencies.eslint && !pkg.dependencies.eslint, 'ESLint must be a peer');
  for (const name of [
    'globals',
    'typescript-eslint',
    '@eslint/js',
    '@stylistic/eslint-plugin',
    '@eslint-react/eslint-plugin',
    'eslint-plugin-react-hooks',
    'eslint-plugin-react-refresh',
  ]) {
    assert(pkg.dependencies[name], `Missing runtime dependency: ${name}`);
  }
  assert.equal(pkg.exports['.'].import, './dist/index.js');
  assert.equal(pkg.exports['.'].types, './dist/index.d.ts');
  const types = readFileSync(join(packageDir, 'dist/index.d.ts'), 'utf8');
  assert.match(types, /llms\.txt/);
  assert.doesNotMatch(types, /defineConfig\(|ConfigOptions|ReactOptions|disableTypeChecked|typescript-eslint|@eslint\/core/);

  const guide = readFileSync(join(packageDir, 'llms.txt'), 'utf8');
  const readme = readFileSync(join(packageDir, 'README.md'), 'utf8');
  const rules = readFileSync(join(packageDir, 'RULES.md'), 'utf8');
  assert(readme.includes('(./llms.txt)') && rules.includes('(./llms.txt)'), 'Missing consumer guide link');
  assert(guide.includes('(./RULES.md)'), 'Missing rule reference');
  const anchors = [...guide.matchAll(/\(\.\/README\.md#([^)]+)\)/g)].map((match) => match[1]);
  assert(anchors.includes('配置接口') && anchors.includes('消费者最佳实践'), 'Missing configuration links');
  const headings = new Set([...readme.matchAll(/^##+ (.+)$/gm)].map((match) => match[1].toLowerCase().replaceAll(' ', '-')));
  for (const anchor of anchors) {
    assert(headings.has(anchor), `Broken consumer guide link: README.md#${anchor}`);
  }
}

function run(args, expected = 0) {
  const result = spawnSync(manager, args, { cwd, encoding: 'utf8' });
  if (result.error) {
    throw result.error;
  }
  const code = result.stderr.match(/\b(?:ERR_[A-Z_]+|E[A-Z]{3,})\b/)?.[0] ?? '';
  assert.equal(result.status, expected, [manager, ...args, 'exit', result.status, code].join(' '));
  return result.stdout.trim();
}

function exec(args, expected = 0) {
  const prefix = manager === 'npm' ? ['exec', '--offline', '--'] : ['exec'];
  return run([...prefix, ...args], expected);
}

function write(path, content) {
  mkdirSync(dirname(join(cwd, path)), { recursive: true });
  writeFileSync(join(cwd, path), content);
}

function verifyTypes() {
  write('tsconfig.json', JSON.stringify({
    compilerOptions: { strict: true, skipLibCheck: false, target: 'ES2022', module: 'NodeNext' },
    files: ['consumer.ts'],
  }));
  write('consumer.ts', `import moderate, { configs } from '@jxsylar/eslint-config';
import { defineConfig, globalIgnores } from 'eslint/config';
import type { Linter } from 'eslint';

const defaults: Linter.Config[] = moderate;
export const full = defineConfig(configs.moderate, configs.react, configs.vite);
export const fallback = defineConfig(defaults);
export default defineConfig(
  globalIgnores(['generated/**']),
  configs.base,
  configs.reactBase,
  {
    files: ['src/**'],
    ignores: ['**/*.spec.ts'],
    extends: [configs.typeChecked, configs.reactTypeChecked],
    languageOptions: { parserOptions: { tsconfigRootDir: '/project' } },
    rules: { 'no-console': 'warn' },
  },
);
`);
  exec(['tsc', '--noEmit']);
}

function lint(...files) {
  const results = JSON.parse(exec(['eslint', ...files, '--format', 'json'], 1));
  for (const result of results) {
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
  }
  return (file) => {
    const result = results.find((entry) => entry.filePath === join(cwd, file));
    assert(result, `Missing lint result for ${file}`);
    return result.messages;
  };
}

function verifyLint() {
  useExample('react');
  write('tsconfig.json', JSON.stringify({ compilerOptions: { strict: true, target: 'ES2022', jsx: 'preserve' }, include: ['src', 'tests'] }));
  write('pass.js', complexitySample(15));
  write('fail.js', complexitySample(16) + "export const fn = new Function('return 1');\n");
  write('src/typed.ts', 'export function identity(x: any) {\n  return x;\n}\nvoid Promise.resolve(1);\n');
  write('src/common.cts', '/* exported value */\nconst value = 42;\nvoid Promise.resolve();\n');
  write('src/Rows.jsx', 'export function Rows({ items }) {\n  return items.map((item) => <span>{item}</span>);\n}\n');
  const messages = lint('pass.js', 'fail.js', 'src/typed.ts', 'src/common.cts', 'src/Rows.jsx');
  assert.deepEqual(messages('pass.js'), []);
  assert(messages('fail.js').some((m) => m.ruleId === 'complexity' && m.severity === 2));
  assert(messages('fail.js').some((m) => m.ruleId === 'no-new-func' && m.severity === 2));
  assert(messages('src/typed.ts').some((m) => m.ruleId === '@typescript-eslint/no-explicit-any' && m.severity === 2));
  assert(messages('src/typed.ts').some((m) => m.ruleId === '@typescript-eslint/no-floating-promises' && m.severity === 2));
  assert.deepEqual(messages('src/common.cts').map((m) => m.ruleId), ['@typescript-eslint/no-floating-promises']);
  assert(messages('src/Rows.jsx').some((m) => m.ruleId === '@eslint-react/no-missing-key' && m.severity === 2));
}

function verifyTypedRules() {
  // 共用声明使每条反例都能在同一个真实 TS 项目中解析。
  const cases = {
    'await-thenable': 'export async function wait() { await 1; }',
    'require-await': 'export async function constant() { return 1; }',
    'no-array-delete': 'delete items[1];',
    'no-base-to-string': 'String({});',
    'no-duplicate-type-constituents': 'export type Duplicate = string | string;',
    'no-redundant-type-constituents': "export type Redundant = string | 'a';",
    'no-for-in-array': 'for (const key in items) { console.log(key); }',
    'no-implied-eval': "setTimeout('run', 1);",
    'no-misused-promises': 'if (Promise.resolve()) { console.log(1); }',
    'no-unnecessary-type-assertion': 'export const value = n as number;',
    'no-unsafe-argument': 'num(x);',
    'no-unsafe-assignment': 'export const b = x;',
    'no-unsafe-call': 'x();',
    'no-unsafe-member-access': 'x.foo();',
    'no-unsafe-return': 'export function mystery() { return x; }',
    'no-unsafe-unary-minus': "export const negative = -'text';",
    'no-unsafe-enum-comparison': 'export const cmp = A.a === B.b;',
    'only-throw-error': "export function fail() { throw 'x'; }",
    'prefer-promise-reject-errors': 'export const rejected = Promise.reject(1);',
    'restrict-plus-operands': 'export const sum = {} + 1;',
    'restrict-template-expressions': 'export const msg = `${{}}`;',
    'unbound-method': 'export const m = new C().method;',
    'no-floating-promises': 'void Promise.resolve(1);',
    'switch-exhaustiveness-check': "export function test(v: 'a' | 'b') { switch (v) { case 'a': return 1; default: return 0; } }",
    'use-unknown-in-catch-callback-variable': 'export const p = Promise.resolve().catch((error) => String(error));',
  };
  const declarations = [
    'const items = [1, 2];',
    'declare const n: number;',
    'declare const x: any;',
    'declare function num(a: number): void;',
    'enum A { a }',
    'enum B { b }',
    'class C { method() { return this; } }',
  ];
  write('src/cases.ts', [...declarations, ...Object.values(cases), ''].join('\n'));
  write('src/good.ts', 'export const p = Promise.resolve(1).catch((error: unknown) => String(error));\n');
  write('src/jsx.d.ts', 'declare namespace JSX { interface Element { type: string } interface IntrinsicElements { div: unknown; span: unknown } }\n');
  write('src/View.tsx', 'export function View({ count }: { count: number }) {\n  return <div>{count && <span />}</div>;\n}\n');
  write('src/SafeView.tsx', 'export function Good({ count }: { count: number }) {\n  return <div>{count > 0 && <span />}</div>;\n}\n');
  const messages = lint('src/cases.ts', 'src/good.ts', 'src/View.tsx', 'src/SafeView.tsx');
  const errors = messages('src/cases.ts');
  for (const [index, rule] of Object.keys(cases).entries()) {
    const line = declarations.length + index + 1;
    assert(errors.some((m) => m.line === line && m.severity === 2 && m.ruleId === '@typescript-eslint/' + rule), `缺少 ${rule} 第 ${line} 行诊断`);
  }
  assert.deepEqual(messages('src/good.ts'), []);
  assert.deepEqual(messages('src/SafeView.tsx'), []);
  assert.deepEqual(messages('src/View.tsx').map((m) => m.ruleId), ['@eslint-react/no-leaked-conditional-rendering']);
}

// 直接运行随包 README 中的示例，避免示例与独立维护的测试配置逐渐分叉。
function useExample(name) {
  const readme = readFileSync(join(packageDir, 'README.md'), 'utf8');
  const examples = [...readme.matchAll(/^<!-- consumer:([\w-]+) -->\r?\n```js\r?\n([\s\S]*?)^```\r?$/gm)];
  const matches = examples.filter((match) => match[1] === name);
  assert.equal(matches.length, 1, `Expected one README example: ${name}`);
  write('eslint.config.mjs', matches[0][2]);
}

const typedSample = 'export const kind = (x: any) => typeof x;\nvoid Promise.resolve(1);\n';
const typedErrors = ['@typescript-eslint/no-explicit-any', '@typescript-eslint/no-floating-promises'];

function verifyQuickStart() {
  write('src/App.jsx', 'export function App() {\n  return <div />;\n}\nexport function helper() {\n  return 42;\n}\n');
  for (const name of ['base', 'react', 'vite']) {
    useExample(name);
    const config = JSON.parse(exec(['eslint', '--print-config', 'src/App.jsx']));
    assert.equal(config.rules['react-hooks/rules-of-hooks']?.[0], name === 'base' ? undefined : 2);
    assert.equal(config.rules['react-refresh/only-export-components']?.[0], name === 'vite' ? 2 : undefined);
  }
  assert.deepEqual(lint('src/App.jsx')('src/App.jsx').map((m) => m.ruleId), ['react-refresh/only-export-components']);
}

function verifyOverrides() {
  useExample('overrides');
  write('src/check.ts', typedSample);
  write('tests/check.ts', typedSample);
  write('src/demo.js', complexitySample(20) + 'console.log(1);\n');
  write('src/complex.js', complexitySample(21));
  const rows = 'export function Rows({ items }) {\n  return items.map((item, i) => <span key={i}>{item}</span>);\n}\n';
  write('src/Rows.jsx', rows);
  write('src/Other.jsx', rows);
  const messages = lint('src/check.ts', 'tests/check.ts', 'src/demo.js', 'src/complex.js', 'src/Rows.jsx', 'src/Other.jsx');
  assert.deepEqual(messages('src/check.ts').map((m) => m.ruleId), typedErrors);
  assert.deepEqual(messages('tests/check.ts'), []);
  assert.deepEqual(messages('src/demo.js').map((m) => [m.ruleId, m.severity]), [['no-console', 2]]);
  assert.deepEqual(messages('src/complex.js').map((m) => [m.ruleId, m.severity]), [['complexity', 2]]);
  assert.deepEqual(messages('src/Rows.jsx'), []);
  assert(messages('src/Other.jsx').some((m) => m.ruleId === '@eslint-react/no-array-index-key' && m.severity === 1));
}

function verifyMonorepo() {
  useExample('monorepo');
  const files = [];
  for (const dir of ['packages/api', 'packages/web']) {
    write(`${dir}/tsconfig.json`, JSON.stringify({ compilerOptions: { strict: true, target: 'ES2022' }, include: ['src'] }));
    write(`${dir}/src/job.ts`, 'void Promise.resolve(1);\n');
    write(`${dir}/src/env.js`, 'document.title.trim();\nprocess.cwd();\n');
    write(`${dir}/src/List.jsx`, 'export function List({ items }) {\n  return items.map((x) => <span>{x}</span>);\n}\n');
    files.push(`${dir}/src/job.ts`, `${dir}/src/env.js`, `${dir}/src/List.jsx`);
  }
  const messages = lint(...files);
  for (const file of files.filter((path) => path.endsWith('.ts'))) {
    assert.deepEqual(messages(file).map((m) => m.ruleId), ['@typescript-eslint/no-floating-promises']);
  }
  assert.deepEqual(messages('packages/web/src/env.js').map((m) => [m.ruleId, m.line]), [['no-undef', 2]]);
  assert.deepEqual(messages('packages/api/src/env.js').map((m) => [m.ruleId, m.line]), [['no-undef', 1]]);
  assert(messages('packages/web/src/List.jsx').some((m) => m.ruleId === '@eslint-react/no-missing-key'));
  assert.deepEqual(messages('packages/api/src/List.jsx'), []);
  assert.equal(exec(['eslint', '--print-config', 'packages/web/tmp/a.js']), 'undefined');
  const api = JSON.parse(exec(['eslint', '--print-config', 'packages/api/tmp/a.js']));
  assert.equal(api.rules['no-console'][0], 1);
}

function verifyPlugin() {
  useExample('plugin');
  write('scripts/task.js', 'debugger;\n');
  write('src/task.js', 'debugger;\n');
  const messages = lint('scripts/task.js', 'src/task.js');
  assert.deepEqual(messages('scripts/task.js').map((m) => m.ruleId), ['team/no-debug']);
  assert.deepEqual(messages('src/task.js').map((m) => m.ruleId), ['no-debugger']);
}

function verifyPreset() {
  useExample('preset');
  const tools = ['tools/job.ts', 'tools/View.tsx', 'src/fixtures/job.ts'];
  for (const path of tools) {
    write(path, typedSample);
  }
  write('src/job.ts', typedSample);
  const messages = lint(...tools, 'src/job.ts', 'src/View.tsx');
  for (const path of tools) {
    assert.deepEqual(messages(path).map((m) => m.ruleId), ['@typescript-eslint/no-explicit-any']);
  }
  assert.deepEqual(messages('src/job.ts').map((m) => m.ruleId), typedErrors);
  assert.deepEqual(messages('src/View.tsx').map((m) => m.ruleId), ['@eslint-react/no-leaked-conditional-rendering']);
}

try {
  copyFileSync(resolve(tarball), join(cwd, 'config.tgz'));
  write('package.json', JSON.stringify({
    name: 'eslint-config-consumer',
    private: true,
    type: 'module',
    packageManager: manager === 'pnpm' ? manifest.packageManager : undefined,
    devDependencies: { [manifest.name]: 'file:config.tgz', eslint, typescript },
  }));
  const flags = manager === 'npm' ? ['--strict-peer-deps', '--no-audit', '--no-fund'] : ['--strict-peer-dependencies'];
  run(['install', '--prefer-offline', '--ignore-scripts', ...flags]);
  verifyPackage();
  if (values.ts7) {
    // 两次安装共用路径，父进程不能缓存首次安装的编译器。
    const cached = Object.keys(createRequire(import.meta.url).cache);
    assert(!cached.some((path) => path.startsWith(cwd + sep)), '父进程缓存了消费者依赖');
    // 第二次仅按消费者锁文件重装，防止首次安装的依赖布局掩盖问题。
    rmSync(join(cwd, 'node_modules'), { recursive: true });
    const install = manager === 'npm' ? ['ci'] : ['install', '--frozen-lockfile'];
    run([...install, '--prefer-offline', '--ignore-scripts', ...flags]);
    verifyPackage();
  }
  if (manager === 'pnpm') {
    assert.equal(exec(['node', '--version']), process.version);
  }
  assert.equal(exec(['eslint', '--version']), 'v' + eslint);
  assert.equal(exec(['tsc', '--version']), 'Version ' + typescript);
  const entry = await import(pathToFileURL(join(packageDir, manifest.exports['.'].import)));
  assert.deepEqual(Object.keys(entry).sort(), ['configs', 'default']);
  assert.deepEqual(Object.keys(entry.configs).sort(), [
    'base',
    'moderate',
    'react',
    'reactBase',
    'reactTypeChecked',
    'typeChecked',
    'vite',
  ]);
  assert.deepEqual(entry.default, entry.configs.moderate);
  verifyTypes();
  verifyQuickStart();
  verifyLint();
  verifyTypedRules();
  verifyOverrides();
  verifyMonorepo();
  verifyPlugin();
  verifyPreset();
  console.log(`${manager} consumer passed on Node ${process.version}, ESLint ${eslint}, TypeScript ${typescript}`);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
