import assert from 'node:assert/strict';
import { realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import manifest from '../package.json' with { type: 'json' };
import typescriptPackage from 'typescript/package.json' with { type: 'json' };

// 每次安装后在消费者目录启动新进程，避免同路径重装复用旧模块或解析结果。
const cwd = process.cwd();
const packageDir = join(cwd, 'node_modules', manifest.name);
const consumer = createRequire(join(cwd, 'package.json'));
const config = createRequire(realpathSync(join(packageDir, 'package.json')));
const tseslint = createRequire(config.resolve('typescript-eslint'));
const parser = createRequire(tseslint.resolve('@typescript-eslint/parser'));
const estree = createRequire(parser.resolve('@typescript-eslint/typescript-estree'));
const service = createRequire(estree.resolve('@typescript-eslint/project-service'));
const internal = realpathSync(join(packageDir, 'node_modules/typescript/package.json'));

assert.equal(consumer('typescript/package.json').version, process.argv[2]);
assert.notEqual(consumer.resolve('typescript/package.json'), internal);
for (const load of [config, tseslint, parser, estree, service]) {
  assert.equal(load.resolve('typescript/package.json'), internal);
  assert.equal(load('typescript').version, typescriptPackage.version);
}
assert.equal(parser.resolve('eslint'), consumer.resolve('eslint'));
