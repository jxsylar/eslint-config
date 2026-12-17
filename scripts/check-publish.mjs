import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import manifest from '../package.json' with { type: 'json' };

function git(...args) {
  return execFileSync('git', args, { encoding: 'utf8' }).trim();
}

assert(!manifest.private, '当前包仍为 private，不能发布到 npm。');
assert.notEqual(process.env.npm_lifecycle_event, 'prepublishOnly', '请通过正式 Git 标签发布已验收的归档。');
assert.equal(process.env.GITHUB_ACTIONS, 'true', '正式发布需要 GitHub Actions');
assert.equal(process.env.GITHUB_EVENT_NAME, 'push', '正式发布仅允许标签推送事件');
assert.equal(process.env.GITHUB_REPOSITORY, 'jxsylar/eslint-config', '发布仓库不匹配');
assert.equal(manifest.name, '@jxsylar/eslint-config', '发布包名不匹配');
assert.match(manifest.version, /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/, '正式发布需要稳定版本号');
const tag = 'v' + manifest.version;
const ref = 'refs/tags/' + tag;
assert.equal(process.env.GITHUB_REF, ref, '触发标签必须与 package.json 版本一致');
assert.equal(git('status', '--porcelain'), '', '正式发布需要干净的工作区');
const head = git('rev-parse', 'HEAD');
const tagObject = git('rev-parse', '--verify', ref);
assert.equal(git('rev-parse', '--verify', `${ref}^{commit}`), head, `${tag} 必须指向 HEAD`);
// 附注标签的对象和它指向的提交拥有不同的 SHA。
assert(process.env.GITHUB_SHA === head || process.env.GITHUB_SHA === tagObject, '触发提交与标签不匹配');
const refs = git('ls-remote', '--refs', 'origin', 'refs/heads/main', ref).split('\n');
assert(refs.includes(tagObject + '\t' + ref), '远端发布标签已移动或删除');
assert(refs.includes(git('rev-parse', 'origin/main') + '\trefs/heads/main'), '远端 main 已变更，请重新运行工作流');
assert(git('rev-list', '--first-parent', 'origin/main').split('\n').includes(head), '发布提交必须在 main 的第一父链上');
const changelog = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
assert(changelog.split(/\r?\n/).includes('## ' + manifest.version), '请将当前版本的变更记录从未发布改为正式版本');
console.log(`发布来源已核对 ${tag} ${head}`);
