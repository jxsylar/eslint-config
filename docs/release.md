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

合并需要用户对具体 PR 给出明确指令。首发时按[首次启用流程](./release.md#首次启用-trusted-publishing)建立信任。后续版本直接走[正式发布](./release.md#正式发布)，无需本地 npm 登录。完整发版在验收通过后同步本地 main，清理已合入的本地分支和本次发布 PR 的远端源分支。仅检查或准备 PR 时跳过清理。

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
2. 进入 `mise run check:package`，清理 `dist/`，执行 `npm pack` 并核对文件清单。从源码计算五种配置，逐项比较 RULES.md 的级别与规则参数和 README 的启用数量。用 npm 分别在 TypeScript 7.0.2 和 6.0.3 项目中安装归档。
3. 模拟过期 JS 残留，执行 `pnpm pack` 并核对文件清单。用 pnpm 验证同样的两种编译器，再验收最低支持版本（Node 24.0.0、ESLint 10.0.0、TypeScript 5.9.3）。

五套独立消费者都启用严格 peer 检查。[验收脚本](../scripts/test-tarball.mjs) 核对默认导出与 `configs.moderate` 等价，七个预设可通过 ESLint 原生 `defineConfig` 组合。验证声明文件、项目的 `tsc` 版本、`.cts` 的 CommonJS 语义和类型感知诊断。运行 README 中带 `consumer:` 标记的示例，包括用 `files` 和 `ignores` 限定 TS 与 React 类型服务范围。

每次安装后，在消费者目录启动独立 Node.js 进程[检查依赖隔离](../scripts/check-isolation.mjs)，确认解析器与项目服务使用包内的 TS 6.0.3、ESLint 来自消费者。TS 7 项目还会删除安装目录，分别用 `npm ci` 和 `pnpm install --frozen-lockfile` 重装。复核时启动新进程，避免读取首次安装的模块缓存。

原生 `npm pack` 和 `pnpm pack` 通过 `prepack` 自动编译，单独打包不会执行完整门禁。维护仓库[使用 hoisted 布局并复制依赖文件](../pnpm-workspace.yaml)，让 npm 能直接收录依赖目录，避免 Linux 上多个文件共享硬链接时 `npm pack` 提前退出。已有硬链接的维护环境需在干净目录重新安装依赖，消费者无需调整配置。

[归档检查](../scripts/check-package.mjs) 核对 [package.json](../package.json) 的 `files` 对应产物及 `bundleDependencies` 中 TypeScript、typescript-eslint、React 插件和它们的运行时依赖，排除 ESLint 和开发工具。

本地要保留已通过消费者验证的 npm 归档，可运行 `KEEP_RELEASE_ARCHIVE=1 mise run check:package`。成功后在 `.tmp/release.tgz` 取包。该命令不会发布。

## 版本与发布来源

- [package.json](../package.json) 是包版本来源，正式标签为 `v<版本号>`。已分发的同名同版本内容不得替换。
- 修复文档或兼容性问题可提升补丁版本。新增默认关闭的能力可提升次版本。新增默认 Error、收紧阈值、删除接口或提高最低运行环境要求按不兼容变更处理。0.x 阶段提升次版本并记录迁移方法，1.0 起提升主版本。
- 每次升级插件或预设都要审阅规则差异。随包依赖的版本由维护仓库的锁文件固定，升级后需重新打包。其他依赖由消费者按声明的范围解析。

## 首次启用 Trusted Publishing

首次推送正式标签前，确认 GitHub 仓库已公开、[发布工作流](../.github/workflows/publish.yml)已合入 main，且 `package.json` 中没有 `private: true`。先暂存临时清单以创建包名，再绑定信任，推送正式标签，等待 GitHub Actions 发布。**正式版通过 npm 验收后才撤销临时暂存项**。本地不构建或上传正式发布包。

### GitHub 发布权限

- 在仓库 Settings → Environments 创建 `npm`，将部署来源限制为 **Tags** 下的 `v*`，不开放分支部署。要实现全自动发布，不设置人工审批步骤。
- 用两条启用的 Ruleset 保护 `v*` 标签。创建限制只允许仓库管理员绕过，更新和删除限制不设例外。管理员推送时可能看到创建限制的绕过提示，需核对远端标签及实际触发的工作流。
- 使用 GitHub 托管的 Ubuntu runner。只有 `publish` 作业申请 `id-token: write`，不配置 `NPM_TOKEN` 或 `NODE_AUTH_TOKEN`。

### 首次创建 npm 包名

已有正式版本时跳过初始化。首次创建或恢复中断的初始化时，在官方源核对账号和暂存列表。若 `npm whoami` 返回 `E401`，执行 `mise exec -- npm login --auth-type=web --registry=https://registry.npmjs.org/`，在浏览器完成登录后重新检查。账号需有 `@jxsylar` 维护权限并启用双因素认证。

```bash
mise exec -- npm whoami --registry=https://registry.npmjs.org/
mise exec -- npm stage list @jxsylar/eslint-config --registry=https://registry.npmjs.org/ --json
```

[首次暂存新包](https://docs.npmjs.com/staged-publishing/)会公开 npm 生成的 `0.0.0-stage` 占位版本。**已有占位版本或暂存项时不要重复暂存**。包级查询可能暂时返回 404，可用[占位版本接口](https://registry.npmjs.org/@jxsylar%2feslint-config/0.0.0-stage)和暂存列表交叉核对。遇到网络或权限错误先排查。仅在确认包名尚未创建且没有待处理项时，从项目根目录执行以下命令。临时目录只含清单，不含项目源码或构建产物。

```bash
(
  set -eu
  dir=$(mktemp -d)
  trap 'rm -r -- "$dir"' EXIT
  printf '%s\n' '{"name":"@jxsylar/eslint-config","version":"0.0.0-bootstrap","license":"MIT"}' > "$dir/package.json"
  mise exec -- npm stage publish "$dir" --tag bootstrap --access public --registry=https://registry.npmjs.org/
)
```

记录暂存 ID，核对包名、版本 `0.0.0-bootstrap` 和标签 `bootstrap`。保留暂存项并进入信任配置，任何阶段都不要批准它。首发时曾因提前撤销唯一暂存项，导致占位版本及包管理接口均返回 404。若发生这种情况，先核实没有正式版本、正式标签和待处理项，再重新暂存并核对信任关系。

### 绑定 npm 信任关系

在首发准备就绪后，使用 [npm Trusted Publishing](https://docs.npmjs.com/trusted-publishers/) 绑定以下配置。恢复操作时先用 `npm trust list` 核对已有配置，匹配时直接复用。npm 要求新配置在两天内成功发布一次，过期后需删除并重新创建。

```bash
mise exec -- npm trust github @jxsylar/eslint-config \
  --repo jxsylar/eslint-config --file publish.yml --env npm \
  --allow-publish --registry=https://registry.npmjs.org/
mise exec -- npm trust list @jxsylar/eslint-config --registry=https://registry.npmjs.org/
```

也可在 npm 包的 Settings → Trusted publishing 中选择 GitHub Actions。Owner 填 `jxsylar`，Repository 填 `eslint-config`，Workflow filename 只填 `publish.yml`，Environment 填 `npm`，勾选 **Allow npm publish**。各字段须与工作流完全匹配。

登录、信任配置和撤销暂存项可能分别要求浏览器验证。在交互式终端按提示回车，由维护者在 npm 页面完成验证。若页面未打开或已失效，取消旧请求，先核对操作是否已生效。仍未生效时只重试当前操作，macOS 可追加 `--browser=/usr/bin/open`。不要在聊天或日志中转发验证链接、凭据或验证码。

## 正式发布

1. 更新 `package.json` 的稳定版本号，将[变更记录](../CHANGELOG.md)中的标题转正，例如 `## 0.1.0`。在 PR 中确认 `Package checks` 通过，合入 main 后等待合并提交的检查也通过。首发时在此完成[信任配置](./release.md#首次启用-trusted-publishing)，保留临时暂存项。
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
4. 执行[发布后验收](./release.md#发布后验收)，确认来源证明和消费者行为，再完成[发布收尾](./release.md#发布收尾)。

失败或中断后先核对发布作业日志和目标版本。若 npm 已接收归档，继续验收，即使工作流随后失败也不重发。仅在确认发布失败、npm 未接收该版本且标签和源码正确时，才重跑失败作业。归档保留三天，过期后重跑整个工作流。若需修正发布提交，使用新版本及新标签，保留原标签。

## 发布后验收

将 `version` 设为已核对的正式版本号，不含 `v`。从仓库根目录查询 npm 官方源，核对版本、完整性摘要和来源证明。新版本应成为 `latest`，复核历史版本时允许该标签已前移。

```bash
mise exec -- npm view "@jxsylar/eslint-config@${version:?}" version dist.integrity dist.attestations dist-tags.latest --prefer-online --registry=https://registry.npmjs.org/
```

若日志显示 npm 正在处理或已接收版本，包信息可能仍显示占位版或返回 404。首发时约 5 分钟后才查到正式版，之后下载归档还短暂返回 404。每隔 15 至 30 秒重试尚未通过的查询或安装，建议观察 10 分钟。超时后保留原标签和暂存项，报告待验收的步骤并从此处恢复。不要据此重跑发布、重推标签或重新暂存。

在仓库外的临时空目录中使用项目指定的 Node.js 和 npm，初始化 ESM 项目，按以下步骤验收。完成后只清理本次创建的目录。

1. 执行 `npm install -D --strict-peer-deps --ignore-scripts --registry=https://registry.npmjs.org/ "@jxsylar/eslint-config@${version:?}" eslint@10 typescript@7`。对照 `package-lock.json` 中该包的版本和 integrity。若本次 Actions 的 `npm-package` 归档仍可下载，在下载目录对 `release.tgz` 执行 `openssl dgst -sha512 -binary release.tgz | openssl base64 -A`，结果加上 `sha512-` 前缀应与 npm 和锁文件的摘要一致。
2. 执行 [`npm audit signatures --json --include-attestations`](https://docs.npmjs.com/cli/v11/commands/npm-audit/#audit-signatures) 验证签名。找到 `verified` 中该包、该版本的 SLSA 来源证明，解码对应的 DSSE payload。核对工作流仓库为 `https://github.com/jxsylar/eslint-config`、路径为 `.github/workflows/publish.yml`、引用为目标标签，且 Git 提交与标签解析出的提交一致。仅有 `dist.attestations` 地址不足以证明验证通过。
3. 使用 [README 基础示例](../README.md#javascript--typescript) 创建 `eslint.config.mjs`。在 `consumer.mts` 中从包名导入 `configs`，从 `eslint/config` 导入 `defineConfig`，写入 `export default defineConfig(configs.moderate);`。用 `npm exec --offline -- tsc --version` 确认项目仍使用 TS 7，再执行 `npm exec --offline -- tsc --noEmit --strict --module nodenext --target ES2022 consumer.mts`，应无类型错误。
4. 在 `sample.js` 写入 `export const equal = (a, b) => a == b;`，运行 `npm exec --offline -- eslint sample.js --format json`。应退出 1，只有一条 `eqeqeq` 错误且无解析错误。将 `==` 改为 `===` 后应退出 0，无诊断。

## 发布收尾

### 首发清理临时暂存项

正式版成为 `latest` 且验收通过后，重新运行 `npm stage list` 核对本次暂存 ID、包名、版本 `0.0.0-bootstrap` 和标签 `bootstrap`。已清理则跳过。仅对确认匹配的项目执行以下命令，将 `stage_id` 设为核实过的 ID。

```bash
mise exec -- npm stage reject "${stage_id:?}" --registry=https://registry.npmjs.org/
mise exec -- npm stage list @jxsylar/eslint-config --registry=https://registry.npmjs.org/ --json
mise exec -- npm view @jxsylar/eslint-config dist-tags versions --prefer-online --registry=https://registry.npmjs.org/
```

确认该暂存项已消失，正式版仍是 `latest`。公开的 `0.0.0-stage` 可能仍列在版本历史中，保留即可。清理失败只重试清理，不重发正式版。

### 同步本地 main 并清理分支

每次完整发布验收通过后，在主检出检查 `git status --short --branch` 和 `git worktree list`。工作区干净、当前在本次发布分支或 main 且 main 未被其他工作树占用时，按顺序执行。使用正式发布时核准的提交 `sha`，恢复时从已验证的标签解析。任一步失败就停止本地清理，保留用户改动和分叉提交。

```bash
(
  set -eu
  git switch main
  git pull --prune --ff-only origin main
  test "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)"
  git merge-base --is-ancestor "${sha:?}" HEAD
  git branch --merged main
)
```

确认 HEAD 与 origin/main 相同且 main 包含发布提交，检查合入列表后在 main 执行 `git delete-merged-branches`。若用户限定了分支范围，只对已核实合入的指定分支执行 `git branch -d <分支名>`。用 `git branch -vv` 和 `git status --short --branch` 复核。不要强删或移动发布标签。

### 清理发布 PR 的远端源分支

本地清理后，用 `gh pr view <编号> -R jxsylar/eslint-config --json state,baseRefName,headRefName,headRefOid,mergeCommit,isCrossRepository` 核对本次发布 PR。仅清理本仓库已合入 main 的 PR 源分支。确认合并提交与发布记录一致，分支未受保护且没有其他打开的 PR 使用它。远端已删除时跳过。不要批量删除其他远端分支。

将 `branch` 和 `head_sha` 分别设为该 PR 的 `headRefName` 和 `headRefOid`。使用合入时的源分支完整 SHA 校验远端，防止检查后出现新提交。若分支已前移、提交不在 origin/main 上或删除被拒绝，保留分支并报告原因，不用新的 SHA 重试。

```bash
(
  set -eu
  ref="refs/heads/${branch:?}"
  git check-ref-format "$ref"
  test "$branch" != main
  test "$(git rev-parse --verify "refs/remotes/origin/$branch")" = "${head_sha:?}"
  git merge-base --is-ancestor "$head_sha" origin/main
  git -c push.followTags=false push --force-with-lease="$ref:$head_sha" origin ":$ref"
  git fetch --prune origin
  git ls-remote --heads origin "$ref" refs/heads/main
)
```

最后一次查询应只返回 `refs/heads/main`。若仍有同名分支，先查明是否被重新创建。
