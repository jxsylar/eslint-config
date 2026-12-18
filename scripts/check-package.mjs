import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { findPackageJSON } from 'node:module';
import { dirname, join, relative, resolve, sep } from 'node:path';
import manifest from '../package.json' with { type: 'json' };

// 从冻结安装的三个入口只遍历运行时依赖。ESLint 由消费者提供，不沿 peer 打包。
function bundleFiles() {
  const visited = new Set();
  const files = [];
  function collect(name, from) {
    const path = findPackageJSON(name, from);
    assert(path, `缺少打包依赖 ${name}`);
    if (visited.has(path)) {
      return;
    }
    visited.add(path);
    const dir = dirname(path);
    const prefix = relative(process.cwd(), dir).split(sep).join('/');
    assert(prefix.startsWith('node_modules/') && name !== 'eslint', `不应封装 ${name}`);
    const pkg = JSON.parse(readFileSync(path, 'utf8'));
    for (const child of Object.keys(pkg.dependencies ?? {})) {
      collect(child, path);
    }
    for (const entry of readdirSync(dir, { recursive: true, withFileTypes: true })) {
      const file = relative(dir, join(entry.parentPath, entry.name)).split(sep).join('/');
      if (entry.isFile() && !file.startsWith('node_modules/') && !file.startsWith('.')) {
        files.push(`${prefix}/${file}`);
      }
    }
  }
  for (const name of manifest.bundleDependencies) {
    collect(name, import.meta.url);
  }
  return files;
}

function verifyFiles(tarball) {
  const files = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' }).trim().split(/\r?\n/);
  const modules = ['index', 'configs/base', 'configs/react'];
  const expected = [
    'LICENSE',
    'README.md',
    'RULES.md',
    'llms.txt',
    'package.json',
    ...modules.flatMap((name) => [`dist/${name}.js`, `dist/${name}.d.ts`]),
    ...bundleFiles(),
  ];
  assert.deepEqual(files.sort(), expected.map((name) => 'package/' + name).sort(), '请检查发布文件清单');
}

assert.equal(process.argv.length, 3, 'Usage: node scripts/check-package.mjs <package.tgz>');
verifyFiles(resolve(process.argv[2]));
