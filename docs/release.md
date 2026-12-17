# npm 发布与验收

`@jxsylar/eslint-config` 的正式发布由 [publish.yml](../.github/workflows/publish.yml) 处理。推送正式版本标签后，GitHub Actions 验收归档，再通过 npm Trusted Publishing 发布。开发分支可以独立运行验收，无须 npm 登录。

## 通过项目 Skill 发版

在本仓库中调用 [`$release-eslint-config`](../.agents/skills/release-eslint-config/SKILL.md)。Skill 会先检查已有 PR、远端标签和 npm 版本，再从未完成的步骤继续。

| 目标 | 调用示例 |
| --- | --- |
| 查看状态 | `$release-eslint-config 只检查当前发布进度` |
| 准备草稿 | `$release-eslint-config 准备下一版，停在草稿 PR` |
| 发布下一版 | `$release-eslint-config 发布下一版` |
| 继续指定版本 | `$release-eslint-config 继续发布 0.1.0` |

合并需要用户对具体 PR 给出明确指令。首发时如需登录 npm 或完成双因素认证，请在本机完成，随后用同一版本继续。

## 日常开发

本地和 CI 都从 [mise 任务](../mise.toml) 进入。`package.json` 中的每个脚本只执行一个操作，不调用 mise。任务顺序、运行时选择和失败中止由 mise 管理。打包检查还需要 Bash、`mktemp` 和 `tar`。

首次在仓库根目录安装工具、最低支持版本的 Node.js 和项目依赖，然后运行日常检查。

```bash
mise install
mise install node@24.0.0
mise run setup
mise run check
```

安装依赖后，仓库的 [ESLint 配置](../eslint.config.mjs) 直接加载 TypeScript 源码，无需构建 `dist/`。使用项目指定的 Node.js 版本运行编辑器的 ESLint 服务。

`check` 依次检查类型、运行 ESLint、清理并编译、执行 Vitest。覆盖率以 [vitest.config.ts](../vitest.config.ts) 的 `src/**/*.ts` 为准，行、语句、分支、函数四项各自至少 80%。任意一项不足即失败。

单独构建用 `mise run build`。用 `mise run check:rules` 直接从源码检查规则清单。有意调整规则时，用 `mise run rules` 生成 [RULES.md](../RULES.md)，审阅差异并同步 [README](../README.md#规则集)。

## GitHub Actions 依赖

[检查](../.github/workflows/check.yml)和[发布](../.github/workflows/publish.yml)工作流统一用主版本号引用 Action，例如 `actions/checkout@v7`。GitHub 按 [actions.lock](../.github/workflows/actions.lock) 中的仓库身份和提交执行。锁文件由 [GitHub 官方扩展](https://docs.github.com/en/actions/how-tos/secure-your-work/lock-workflow-dependencies) 生成，和工作流一起提交，不手工修改。

首次使用运行 `gh extension install github/gh-actions-lock`。在仓库根目录按需执行以下命令。

| 操作 | 命令 |
| --- | --- |
| 新增或修改 Action 引用，保留主版本写法 | `gh actions-lock --no-narrow` |
| 离线检查工作流与锁文件是否一致 | `gh actions-lock --verify-local` |
| 联网核对锁定提交和上游引用，不写文件 | `gh actions-lock --verify` |
| 审阅上游变更后更新锁定提交 | `gh actions-lock --relock --no-narrow` |

### 用 act 在本地复验

`act 0.2.89` 和 `0.2.99` 能加载这两个工作流，但不会强制执行锁文件。直接运行时会按 YAML 中的标签或本地缓存选择 Action。要按锁定提交复验 `check.yml`，可使用 Docker、`act` 和 Mike Farah 的 `yq` v4 临时展开直接引用。

```bash
(
  set -eu
  gh actions-lock --verify-local
  dir=$(mktemp -d)
  trap 'rm -r -- "$dir"' EXIT
  yq 'load(".github/workflows/actions.lock").dependencies as $deps |
    (.jobs[].steps[] | select(has("uses")) | .uses) |=
      (split("@")[0] + "@" + ($deps[.].commit | sub("^sha1-"; "")))' \
    .github/workflows/check.yml > "$dir/check.yml"
  mise exec -- act workflow_dispatch -W "$dir/check.yml" -j release-check \
    -P ubuntu-latest=catthehacker/ubuntu:act-latest --container-daemon-socket=- \
    --env-file /dev/null --secret-file /dev/null --input-file /dev/null --var-file /dev/null
)
```

此命令仅用于本地检查。默认情况下 `act` 会复制本地工作区来模拟 checkout。临时展开只覆盖当前工作流的直接引用，无法验证 GitHub 对仓库身份和传递依赖的校验，也不执行 npm 发布。

## 发布门禁

```bash
mise run check:release
```

本地和 [GitHub Actions](../.github/workflows/check.yml) 共用此命令。PR、推送到 main 和手动运行 check.yml 均只做检查。门禁依次完成以下步骤，任何一步失败都会停止后续步骤。

1. 按冻结锁文件安装依赖，运行 `mise run check`。
2. 进入 `mise run check:package`，清理 `dist/`，执行 `npm pack` 并核对文件清单。从源码计算五种配置，逐项比较 RULES.md 的级别与规则参数和 README 的启用数量。用 npm 在独立项目安装并验证该包。
3. 模拟过期 JS 残留，执行 `pnpm pack`，再次核对文件清单，确保只包含预期 JS、声明、许可证、元数据和消费者文档。用 pnpm 在当前版本和最低版本（Node 24.0.0、ESLint 10.0.0、TypeScript 5.9.3）下分别安装并验证同一份产物。

三套独立消费者都校验依赖、公开导出、类型、文档导航和七个 README 示例。示例前的 `consumer:` 标记由 [验收脚本](../scripts/test-tarball.mjs) 读取。日常检查完成后清理临时包与消费者目录。正式发布时额外保留通过验证的 npm 归档。

原生 `npm pack` 和 `pnpm pack` 通过 `prepack` 自动运行一次 TypeScript 编译，无需安装 mise。`dist/` 始终留在 Git 忽略列表，分发文件由 [package.json](../package.json) 的 `files` 逐项指定。单独打包不会执行完整门禁。

## 版本与发布来源

- [package.json](../package.json) 是包版本来源，正式标签为 `v<版本号>`。已分发的同名同版本内容不得替换。
- 修复文档或兼容性问题可提升补丁版本。新增默认关闭的能力可提升次版本。新增默认 Error、收紧阈值、删除接口或提高最低运行环境要求按不兼容变更处理。0.x 阶段提升次版本并记录迁移方法，1.0 起提升主版本。
- 每次升级插件或预设都要审阅规则差异。锁文件只固定维护仓库的依赖，消费者按包声明的范围解析。

## 首次启用 Trusted Publishing

首次推送正式标签前，确认 GitHub 仓库已公开、[发布工作流](../.github/workflows/publish.yml)已合入 main，且 `package.json` 中没有 `private: true`。由有相应权限的维护者完成以下配置。

### GitHub 发布权限

- 在仓库 Settings → Environments 创建 `npm`，将部署来源限制为 **Tags** 下的 `v*`，不开放分支部署。要实现全自动发布，不设置人工审批步骤。
- 在仓库 Rulesets 中保护 `v*` 标签，只让发布维护者创建，禁止更新和删除。标签推送会执行标签指向的工作流，应限制创建权限。
- 使用 GitHub 托管的 Ubuntu runner。只有 `publish` 作业申请 `id-token: write`，不配置 `NPM_TOKEN` 或 `NODE_AUTH_TOKEN`。

### 首次创建 npm 包名

若 npm 已有该包且当前账号有维护权限，跳过本节。首次创建时，先在官方源登录拥有 `@jxsylar` 权限且启用了双因素认证的账号。即使默认源是镜像，也要对官方源执行登录和身份检查。

```bash
mise exec -- npm login --registry=https://registry.npmjs.org/
mise exec -- npm whoami --registry=https://registry.npmjs.org/
```

[首次暂存新包](https://docs.npmjs.com/staged-publishing/)会立即公开 npm 生成的 `0.0.0-stage` 占位版本。暂存项只含临时清单，版本使用 `0.0.0-bootstrap`，避免占用正式的 `0.1.0`。在项目根目录执行以下一次性操作。

```bash
(
  set -eu
  dir=$(mktemp -d)
  trap 'rm -r -- "$dir"' EXIT
  printf '%s\n' '{"name":"@jxsylar/eslint-config","version":"0.0.0-bootstrap","license":"MIT"}' > "$dir/package.json"
  mise exec -- npm stage publish "$dir" --tag bootstrap --access public --registry=https://registry.npmjs.org/
)
```

记录返回的暂存 ID。不要批准 `0.0.0-bootstrap`。核对包名和版本后，用 `mise exec -- npm stage reject <暂存ID> --registry=https://registry.npmjs.org/` 清除该暂存项。已有占位版本时，直接进入信任配置。

### 绑定 npm 信任关系

在首发准备就绪后，使用 [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) 绑定以下配置。npm 要求新配置在两天内成功发布一次，过期后需删除并重新创建。

```bash
mise exec -- npm trust github @jxsylar/eslint-config \
  --repo jxsylar/eslint-config --file publish.yml --env npm \
  --allow-publish --registry=https://registry.npmjs.org/
mise exec -- npm trust list @jxsylar/eslint-config --registry=https://registry.npmjs.org/
```

也可在 npm 包的 Settings → Trusted publishing 中选择 GitHub Actions。Owner 填 `jxsylar`，Repository 填 `eslint-config`，Workflow filename 只填 `publish.yml`，Environment 填 `npm`，勾选 **Allow npm publish**。各字段须与工作流完全匹配。

## 正式发布

1. 更新 `package.json` 的稳定版本号，将[变更记录](../CHANGELOG.md)中的标题转正，例如 `## 0.1.0`。在 PR 中确认 `Package checks` 通过，合入 main。
2. 执行 `git fetch --prune origin`，用 `git log --first-parent origin/main` 核对通过检查的发布提交。将 `version` 设为该提交的包版本号（例如 `0.1.0`），将 `sha` 设为该提交的完整 SHA。确认 npm 没有该版本且远端没有同名标签。若本地已有同名标签，先核实来源和目标，确认无误才可复用。以下命令会触发公开发布。

   ```bash
   (
     set -eu
     tag="v${version:?}"
     ref="refs/tags/$tag"
     git rev-list --first-parent origin/main | grep -Fx "${sha:?}"
     if ! git show-ref --verify --quiet "$ref"; then
       git tag -a "$tag" "$sha" -m "$tag"
     fi
     test "$(git rev-parse --verify "$ref^{commit}")" = "$sha"
     git -c push.followTags=false push origin "$ref:$ref"
   )
   ```

3. 查看 Actions → Publish to npm。工作流仅处理本公开仓库新建的稳定标签。分支推送、预发布标签、强制移动和删除标签都不会发布。
   - `prepare` 运行 `mise run release:prepare`。[来源检查](../scripts/check-publish.mjs)核对包名、版本、标签、事件 SHA、远端引用、干净检出、main 第一父链和变更记录。随后运行完整的 `check:release`，上传经 npm 消费者实际安装的归档，将 SHA-256 传给下一作业。
   - `publish` 在独立 runner 下载同一份归档，执行 `mise run publish`。重新核对来源与 SHA-256 后，通过 OIDC 将归档和 provenance 发布到 npm 公共源。作业不安装项目依赖，不重新编译。直接从源码目录运行 `npm publish` 会被 `prepublishOnly` 拦截。
4. 执行[发布后验收](./release.md#发布后验收)，确认来源证明和消费者行为。

失败重试前先查询目标版本。版本已上线时不要重复发布。若未上线且标签和源码仍正确，可在 GitHub 重跑失败的作业。归档保留三天，过期后重跑整个工作流。若需修正发布提交，使用新版本及新标签，保留原标签。

## 发布后验收

将 `version` 设为已核对的正式版本号，不含 `v`。从仓库根目录查询 npm 官方源，核对版本、完整性摘要和来源证明。新版本应成为 `latest`，复核历史版本时允许该标签已前移。

```bash
mise exec -- npm view "@jxsylar/eslint-config@${version:?}" version dist.integrity dist.attestations dist-tags.latest --registry=https://registry.npmjs.org/
```

在仓库外的临时空目录中使用项目指定的 Node.js 和 npm，初始化 ESM 项目，按以下步骤验收。完成后只清理本次创建的目录。

1. 执行 `npm install -D --ignore-scripts --registry=https://registry.npmjs.org/ "@jxsylar/eslint-config@${version:?}" eslint@10 typescript@6.0`。对照 `package-lock.json` 中该包的版本和 integrity，确认安装的是刚才查询的归档。
2. 执行 [`npm audit signatures --json --include-attestations`](https://docs.npmjs.com/cli/v11/commands/npm-audit/#audit-signatures) 验证签名。找到 `verified` 中该包、该版本的 SLSA 来源证明，解码对应的 DSSE payload。核对工作流仓库为 `https://github.com/jxsylar/eslint-config`、路径为 `.github/workflows/publish.yml`、引用为目标标签，且 Git 提交与标签解析出的提交一致。仅有 `dist.attestations` 地址不足以证明验证通过。
3. 使用 [README 基础示例](../README.md#javascript--typescript) 创建 `eslint.config.mjs`。在 `consumer.mts` 中从包名导入 `defineConfig` 和类型 `ConfigOptions`，用该类型声明选项并调用函数。执行 `npm exec --offline -- tsc --noEmit --strict --module nodenext --target ES2022 consumer.mts`，应无类型错误。
4. 在 `sample.js` 写入 `export const equal = (a, b) => a == b;`，运行 `npm exec --offline -- eslint sample.js --format json`。应退出 1，只有一条 `eqeqeq` 错误且无解析错误。将 `==` 改为 `===` 后应退出 0，无诊断。
