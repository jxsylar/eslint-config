import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import eslintPackage from 'eslint/package.json' with { type: 'json' };
import typescriptPackage from 'typescript/package.json' with { type: 'json' };

const [tarball, mode, ...extra] = process.argv.slice(2);
assert(tarball && !extra.length && [undefined, '--minimum', '--npm'].includes(mode), 'Usage: node scripts/test-tarball.mjs <package.tgz> [--minimum | --npm]');
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const manager = mode === '--npm' ? 'npm' : 'pnpm';
const minimum = mode === '--minimum';
const eslint = minimum ? '10.0.0' : eslintPackage.version;
const typescript = minimum ? '5.9.3' : typescriptPackage.version;
if (minimum) {
  assert.equal(process.version, 'v24.0.0', 'Run --minimum with Node.js 24.0.0');
}

const cwd = realpathSync(mkdtempSync(join(tmpdir(), 'eslint-config-consumer-')));
const packageDir = join(cwd, 'node_modules', manifest.name);

function verifyPackage() {
  const pkg = JSON.parse(readFileSync(join(packageDir, 'package.json'), 'utf8'));
  assert.equal(pkg.name, manifest.name);
  assert.equal(pkg.version, manifest.version);
  assert.equal(pkg.license, 'MIT');
  assert.equal(pkg.publishConfig.access, 'public');
  assert.equal(pkg.publishConfig.registry, 'https://registry.npmjs.org/');
  assert(pkg.peerDependencies.typescript && !pkg.dependencies.typescript, 'TypeScript must be a peer');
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
  assert.match(readFileSync(join(packageDir, 'dist/index.d.ts'), 'utf8'), /llms\.txt/);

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
  write('consumer.ts', `import { defineConfig as shared, type ConfigOptions, type ReactOptions } from '@jxsylar/eslint-config';
import { defineConfig } from 'eslint/config';
import type { Linter } from 'eslint';

const react: ReactOptions = { vite: true };
const options: ConfigOptions = { environment: 'mixed', react };
const configs: Linter.Config[] = [...shared(options), { rules: { 'no-console': 'warn' } }];
export default defineConfig(configs, { files: ['src/**/*.ts'], extends: [shared()] });
`);
  exec(['tsc', '--noEmit']);
}

function branched(complexity) {
  const branches = Array.from({ length: complexity - 1 }, (_, i) => `  if (n === ${i}) {\n    return ${i};\n  }\n`);
  return `export function select(n) {\n${branches.join('')}  return -1;\n}\n`;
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
  write('pass.js', branched(15));
  write('fail.js', branched(16) + "export const fn = new Function('return 1');\n");
  write('src/typed.ts', 'export function identity(x: any) {\n  return x;\n}\nvoid Promise.resolve(1);\n');
  write('src/Rows.jsx', 'export function Rows({ items }) {\n  return items.map((item) => <span>{item}</span>);\n}\n');
  const messages = lint('pass.js', 'fail.js', 'src/typed.ts', 'src/Rows.jsx');
  assert.deepEqual(messages('pass.js'), []);
  assert(messages('fail.js').some((m) => m.ruleId === 'complexity' && m.severity === 2));
  assert(messages('fail.js').some((m) => m.ruleId === 'no-new-func' && m.severity === 2));
  assert(messages('src/typed.ts').some((m) => m.ruleId === '@typescript-eslint/no-explicit-any' && m.severity === 2));
  assert(messages('src/typed.ts').some((m) => m.ruleId === '@typescript-eslint/no-floating-promises' && m.severity === 2));
  assert(messages('src/Rows.jsx').some((m) => m.ruleId === '@eslint-react/no-missing-key' && m.severity === 2));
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
  write('src/demo.js', branched(20) + 'console.log(1);\n');
  write('src/complex.js', branched(21));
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
  // 基础验收完成后才安装示例直接导入的依赖，避免掩盖本包缺少运行时依赖的问题。
  run(['add', '-D', '--prefer-offline', '--ignore-scripts', 'typescript-eslint@' + manifest.dependencies['typescript-eslint']]);
  useExample('preset');
  write('tools/job.ts', typedSample);
  write('src/job.ts', typedSample);
  const messages = lint('tools/job.ts', 'src/job.ts');
  assert.deepEqual(messages('tools/job.ts').map((m) => m.ruleId), ['@typescript-eslint/no-explicit-any']);
  assert.deepEqual(messages('src/job.ts').map((m) => m.ruleId), typedErrors);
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
  if (manager === 'pnpm') {
    assert.equal(exec(['node', '--version']), process.version);
  }
  assert.equal(exec(['eslint', '--version']), 'v' + eslint);
  assert.equal(exec(['tsc', '--version']), 'Version ' + typescript);
  verifyTypes();
  verifyQuickStart();
  verifyLint();
  verifyOverrides();
  verifyMonorepo();
  verifyPlugin();
  verifyPreset();
  console.log(`${manager} consumer passed on Node ${process.version}, ESLint ${eslint}, TypeScript ${typescript}`);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
