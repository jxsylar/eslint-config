import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import manifest from '../package.json' with { type: 'json' };

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

assert(!manifest.private, '当前包仍为 private，不能发布到 npm。');
if (process.env.npm_lifecycle_event === 'prepublishOnly') {
  assert.equal(process.env.RELEASE_CHECKS_PASSED, '1', '请通过项目发布任务完成质量门禁后再发布。');
}
assert.match(manifest.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/, '正式发布需要稳定版本号');
const tag = 'v' + manifest.version;
assert.equal(git('status', '--porcelain'), '', '正式发布需要干净的工作区');
const head = git('rev-parse', 'HEAD');
assert.equal(git('rev-parse', '--verify', `refs/tags/${tag}^{commit}`), head, `${tag} 必须指向 HEAD`);
const [main] = git('ls-remote', '--exit-code', 'origin', 'refs/heads/main').split(/\s+/);
assert.equal(git('rev-parse', 'origin/main'), main, '请先运行 git fetch --prune origin 同步主分支');
assert(git('rev-list', '--first-parent', 'origin/main').split('\n').includes(head), '发布提交必须在 main 的第一父链上');
const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
assert(changelog.split(/\r?\n/).includes('## ' + manifest.version), '请将当前版本的变更记录从未发布改为正式版本');
console.log(`发布来源已核对 ${tag} ${head}`);
