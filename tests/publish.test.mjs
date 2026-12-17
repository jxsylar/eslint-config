import { afterEach, describe, expect, it, vi } from 'vitest';

const head = '1'.repeat(40);
const main = '2'.repeat(40);
const tag = '3'.repeat(40);
const ref = 'refs/tags/v0.1.0';

// 运行实际入口，隔离 Git、清单和变更记录，不访问远端或修改本地引用。
function checkPublish({
  tagObject = tag,
  tagCommit = head,
  remoteTag = tagObject,
  remoteMain = main,
  firstParents = [main, head],
  status = '',
  changelog = '## 0.1.0',
  manifest = {},
  env = {},
} = {}) {
  const commands = new Map([
    ['status --porcelain', status],
    ['rev-parse HEAD', head],
    ['rev-parse --verify ' + ref, tagObject],
    ['rev-parse --verify ' + ref + '^{commit}', tagCommit],
    ['rev-parse origin/main', main],
    ['rev-list --first-parent origin/main', firstParents.join('\n')],
    ['ls-remote --refs origin refs/heads/main ' + ref, remoteMain + '\trefs/heads/main\n' + remoteTag + '\t' + ref],
  ]);
  vi.doMock('node:child_process', () => ({
    execFileSync(command, args) {
      expect(command).toBe('git');
      const key = args.join(' ');
      if (!commands.has(key)) {
        throw new Error('未预期的 Git 命令 ' + key);
      }
      return commands.get(key);
    },
  }));
  vi.doMock('node:fs', () => ({ readFileSync: () => changelog }));
  vi.doMock('../package.json', () => ({
    default: { name: '@jxsylar/eslint-config', version: '0.1.0', ...manifest },
  }));
  const event = {
    GITHUB_ACTIONS: 'true',
    GITHUB_EVENT_NAME: 'push',
    GITHUB_REPOSITORY: 'jxsylar/eslint-config',
    GITHUB_REF: ref,
    GITHUB_SHA: head,
    npm_lifecycle_event: 'check:publish',
    ...env,
  };
  for (const [key, value] of Object.entries(event)) {
    vi.stubEnv(key, value);
  }
  return import('../scripts/check-publish.mjs');
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.doUnmock('node:child_process');
  vi.doUnmock('node:fs');
  vi.doUnmock('../package.json');
  vi.resetModules();
});

describe('publish source checks', () => {
  it.each([
    ['annotated tag with commit SHA', {}],
    ['annotated tag with tag SHA', { env: { GITHUB_SHA: tag } }],
    ['lightweight tag', { tagObject: head }],
  ])('accepts a stable %s on the main first-parent chain', async (_name, options) => {
    await expect(checkPublish(options)).resolves.toBeDefined();
  });

  it.each([
    ['private package', { manifest: { private: true } }, /仍为 private/],
    ['direct npm publish', { env: { npm_lifecycle_event: 'prepublishOnly' } }, /通过正式 Git 标签/],
    ['non-Actions run', { env: { GITHUB_ACTIONS: 'false' } }, /需要 GitHub Actions/],
    ['manual dispatch', { env: { GITHUB_EVENT_NAME: 'workflow_dispatch' } }, /仅允许标签推送/],
    ['different repository', { env: { GITHUB_REPOSITORY: 'other/eslint-config' } }, /发布仓库不匹配/],
    ['different package', { manifest: { name: 'other' } }, /发布包名不匹配/],
    ['prerelease', { manifest: { version: '0.1.0-rc.1' } }, /稳定版本号/],
    ['version mismatch', { env: { GITHUB_REF: 'refs/tags/v0.1.1' } }, /版本一致/],
    ['branch push', { env: { GITHUB_REF: 'refs/heads/main' } }, /触发标签/],
    ['dirty checkout', { status: ' M package.json' }, /干净的工作区/],
    ['different HEAD', { tagCommit: main }, /必须指向 HEAD/],
    ['different event SHA', { env: { GITHUB_SHA: main } }, /触发提交与标签不匹配/],
    ['moved tag', { remoteTag: head }, /远端发布标签/],
    ['moved main', { remoteMain: head }, /远端 main 已变更/],
    ['side branch commit', { firstParents: [main] }, /第一父链/],
    ['unreleased changelog', { changelog: '## 0.1.0（未发布）' }, /变更记录/],
  ])('rejects %s', async (_name, options, reason) => {
    await expect(checkPublish(options)).rejects.toThrow(reason);
  });
});
