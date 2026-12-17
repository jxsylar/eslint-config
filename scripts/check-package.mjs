import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';

function verifyFiles(tarball) {
  const files = execFileSync('tar', ['-tzf', tarball], { encoding: 'utf8' }).trim().split(/\r?\n/);
  const modules = ['index', 'types', 'configs/base', 'configs/react'];
  const expected = [
    'LICENSE',
    'README.md',
    'RULES.md',
    'llms.txt',
    'package.json',
    ...modules.flatMap((name) => [`dist/${name}.js`, `dist/${name}.d.ts`]),
  ];
  assert.deepEqual(files.sort(), expected.map((name) => 'package/' + name).sort(), '请检查发布文件清单');
}

assert.equal(process.argv.length, 3, 'Usage: node scripts/check-package.mjs <package.tgz>');
verifyFiles(resolve(process.argv[2]));
