import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const name = '@jxsylar/eslint-config';
const stable = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const origin = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)jxsylar\/eslint-config(?:\.git)?\/?$/;

function run(command, ...args) {
  try {
    return execFileSync(command, args, {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'pipe'],
      timeout: 30_000,
      maxBuffer: 16 * 1024 * 1024,
    }).trim();
  } catch {
    throw new Error(command + ' 查询失败，请检查工具、网络和访问权限。');
  }
}

function readJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    throw new Error('无法解析版本信息，请检查 package.json 或 npm 响应。');
  }
}

function registry() {
  // 公开元数据不需要 npm 登录。只有官方源明确返回包不存在时才进入首次初始化。
  const response = run('curl', '-q', '-sS', '-w', '\n%{http_code}', 'https://registry.npmjs.org/@jxsylar%2feslint-config');
  const code = response.slice(-3);
  if (code !== '200' && code !== '404') {
    throw new Error('npm 查询失败，HTTP ' + code + '，无法确认发布状态。');
  }
  const data = readJson(response.slice(0, -3));
  if (code === '404' && data?.error === 'Not found') {
    return null;
  }
  if (code !== '200' || data?.name !== name || !data.versions || typeof data.versions !== 'object' || Array.isArray(data.versions)) {
    throw new Error('npm 返回异常，HTTP ' + code + '，无法确认发布状态。');
  }
  return data;
}

function stateOf(data, version, tagObject) {
  if (data && Object.hasOwn(data.versions, version)) {
    return 'published';
  }
  if (tagObject) {
    return 'tagged';
  }
  if (!data) {
    return 'bootstrap';
  }
  if (Object.keys(data.versions).length === 1 && Object.hasOwn(data.versions, '0.0.0-stage')) {
    return 'placeholder';
  }
  return 'unpublished';
}

function gitStatus(version) {
  for (const args of [[], ['--push']]) {
    if (!origin.test(run('git', 'remote', 'get-url', ...args, '--all', 'origin'))) {
      throw new Error('请核对 origin 拉取和推送地址，应指向 github.com/jxsylar/eslint-config。');
    }
  }
  const tag = 'v' + version;
  const ref = 'refs/tags/' + tag;
  const remote = run('git', 'ls-remote', 'origin', 'refs/heads/main', ref, ref + '^{}');
  const refs = new Map(remote.split('\n').map((line) => line.split('\t').reverse()));
  const main = refs.get('refs/heads/main');
  if (!main) {
    throw new Error('无法确定远端 main 提交。');
  }
  const tagObject = refs.get(ref) ?? null;
  return {
    tag,
    main,
    localTag: run('git', 'tag', '--list', tag) === tag,
    tagObject,
    tagCommit: refs.get(ref + '^{}') ?? tagObject,
  };
}

function readTarget() {
  const manifest = readJson(readFileSync('package.json', 'utf8'));
  const version = process.argv[2] ?? manifest?.version;
  if (manifest?.name !== name || process.argv.length > 3 || typeof version !== 'string' || !stable.test(version)) {
    throw new Error('请在 eslint-config 仓库根目录执行，可传入一个不带 v 前缀的正式版本号。');
  }
  return { version, manifestVersion: manifest.version };
}

function inspectRelease() {
  const { version, manifestVersion } = readTarget();
  const git = gitStatus(version);
  const data = registry();
  const versions = Object.keys(data?.versions ?? {}).filter((v) => stable.test(v));
  const dist = data?.versions[version]?.dist;
  return {
    version,
    manifestVersion,
    ...git,
    state: stateOf(data, version, git.tagObject),
    highestStable: versions.sort((a, b) => a.localeCompare(b, 'en', { numeric: true })).at(-1) ?? null,
    latest: data?.['dist-tags']?.latest ?? null,
    integrity: dist?.integrity ?? null,
    attestations: Boolean(dist?.attestations?.url),
  };
}

try {
  console.log(JSON.stringify(inspectRelease(), null, 2));
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
