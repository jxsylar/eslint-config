import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const [tarball, mode] = process.argv.slice(2);
assert(tarball && (mode === undefined || mode === '--minimum'), 'Usage: node scripts/test-tarball.mjs <package.tgz> [--minimum]');
const manifest = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
const minimum = mode === '--minimum';
const eslint = minimum ? '10.0.0' : manifest.devDependencies.eslint;
const typescript = minimum ? '5.9.3' : manifest.devDependencies.typescript;
if (minimum) {
  assert.equal(process.version, 'v24.0.0', 'Run --minimum with Node.js 24.0.0');
}

const cwd = mkdtempSync(join(tmpdir(), 'eslint-config-consumer-'));

function pnpm(args, expected = 0) {
  const result = spawnSync('pnpm', args, { cwd, encoding: 'utf8' });
  if (result.error) {
    throw result.error;
  }
  assert.equal(result.status, expected, ['pnpm', ...args, result.stdout, result.stderr].join(' '));
  return result.stdout.trim();
}

function write(path, content) {
  writeFileSync(join(cwd, path), content);
}

function branched(complexity) {
  const branches = Array.from({ length: complexity - 1 }, (_, i) => `  if (n === ${i}) {\n    return ${i};\n  }\n`);
  return `export function select(n) {\n${branches.join('')}  return -1;\n}\n`;
}

function verifyLint() {
  write('eslint.config.mjs', "import { defineConfig } from '@jxsylar/eslint-config';\nexport default defineConfig({ react: true });\n");
  write('tsconfig.json', JSON.stringify({ compilerOptions: { strict: true, target: 'ES2022', jsx: 'preserve' }, include: ['src'] }));
  write('pass.js', branched(15));
  write('fail.js', branched(16) + "export const fn = new Function('return 1');\n");
  write('src/typed.ts', 'export function identity(x: any) {\n  return x;\n}\nvoid Promise.resolve(1);\n');
  write('src/Rows.jsx', 'export function Rows({ items }) {\n  return items.map((item) => <span>{item}</span>);\n}\n');
  const results = JSON.parse(pnpm(['exec', 'eslint', 'pass.js', 'fail.js', 'src/typed.ts', 'src/Rows.jsx', '--format', 'json'], 1));
  const messages = (path) => results.find((result) => result.filePath.endsWith(path)).messages;
  assert.deepEqual(messages('pass.js'), []);
  assert(messages('fail.js').some((m) => m.ruleId === 'complexity' && m.severity === 2));
  assert(messages('fail.js').some((m) => m.ruleId === 'no-new-func' && m.severity === 2));
  assert(messages('typed.ts').some((m) => m.ruleId === '@typescript-eslint/no-explicit-any' && m.severity === 2));
  assert(messages('typed.ts').some((m) => m.ruleId === '@typescript-eslint/no-floating-promises' && m.severity === 2));
  assert(messages('Rows.jsx').some((m) => m.ruleId === '@eslint-react/no-missing-key' && m.severity === 2));
}

try {
  copyFileSync(resolve(tarball), join(cwd, 'config.tgz'));
  write('package.json', JSON.stringify({
    name: 'eslint-config-consumer',
    private: true,
    type: 'module',
    packageManager: manifest.packageManager,
    devDependencies: { [manifest.name]: 'file:config.tgz', eslint, typescript },
  }));
  pnpm(['install', '--prefer-offline']);
  assert.equal(pnpm(['exec', 'node', '--version']), process.version);
  assert.equal(pnpm(['exec', 'eslint', '--version']), 'v' + eslint);
  assert.equal(pnpm(['exec', 'tsc', '--version']), 'Version ' + typescript);
  mkdirSync(join(cwd, 'src'));
  verifyLint();
  console.log(`Tarball consumer passed on Node ${process.version}, ESLint ${eslint}, TypeScript ${typescript}`);
} finally {
  rmSync(cwd, { recursive: true, force: true });
}
