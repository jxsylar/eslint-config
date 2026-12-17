---
name: release-eslint-config
description: 为 jxsylar/eslint-config 准备、执行、恢复或核验 npm 正式发版。适用于首次启用 Trusted Publishing、发布指定版本或下一版、继续发布 PR、跟踪 Git Tag 工作流和排查失败。不用于消费项目接入或普通规则开发。
---

# 发布 @jxsylar/eslint-config

完整发版从当前进度继续，直到 npm 验收、首发暂存项清理及本地和远端分支收尾完成。只检查、准备 PR、暂不合并等限定优先。调用 Skill 本身不授予合并、修改仓库权限或公开发布的权限。

在仓库根目录工作。先读 [AGENTS.md](../../../AGENTS.md) 和[发布手册](../../../docs/release.md)。以 [package.json](../../../package.json)、[工作流](../../../.github/workflows/publish.yml) 和[来源检查](../../../scripts/check-publish.mjs) 为准。使用项目的 mise 工具链和已配置的 Git 身份。

## 1. 确认目标与断点

检查分支、工作区、上游和已有 PR。保护用户改动。用以下只读查询核对 GitHub 和官方 npm 源，不能把超时或鉴权失败当成版本不存在。只读请求仅查询和报告，不进入任何写入或重试步骤。

```bash
mise exec -- node .agents/skills/release-eslint-config/scripts/status.mjs
gh pr list -R jxsylar/eslint-config --base main --state open --json number,title,headRefName,headRefOid,isDraft,url
```

[状态脚本](scripts/status.mjs) 默认查询当前清单版本。指定版本时去掉前缀 `v`，作为唯一位置参数。只接受稳定的 `X.Y.Z`。确定版本后重新查询该版本。脚本只读取本地清单、Git 引用和 npm 公开元数据，不检查 PR、OIDC 或审批。

- 优先使用用户指定的版本。未指定时先找未完成的发布，核对相关 PR、远端 main 的清单和已有标签，避免重复升版。没有待续发布且用户要求发版时，按“发下一版”处理。首次正式版本为 `0.1.0`，忽略占位和预发布版本。
- 要求“发下一版”时，比较 `highestStable` 对应标签以来的实际变更，按[版本策略](../../../docs/release.md#版本与发布来源)确定版本并说明依据。已有未发布版本先核对是否覆盖这些变更。没有新内容时不凭空升版。若目标存在实质歧义，先澄清。
- 已有同版本标签或 npm 记录时先按下表恢复。准备新版本时核对它高于已发布的最高稳定版，检查是否有其他发布正在进行。

| state | 下一步 |
| --- | --- |
| `published` | 该版本已上线。直接执行第 5 步，缺标签或证明时报告差异，禁止补推标签触发重复发布。 |
| `tagged` | 远端已有标签，核对 `tagCommit`，直接进入第 4 步跟踪或恢复。 |
| `bootstrap` | 包级查询返回 404，可能有延迟。若曾发布过或已有其他正式标签，查明矛盾。否则先做第 2 步，第 3 步核实占位版本和暂存列表后再决定是否初始化。 |
| `placeholder` | 只有占位版本。先做第 2 步，再复用包名，保留暂存项并核对信任关系。 |
| `unpublished` | 包已存在，目标版本尚未发布。按第 2 步继续。 |

## 2. 准备版本和 PR

若目标及预期变更已在远端 main 上正确就绪，核对对应提交和检查后跳过重复改动。否则复用相关分支或从最新 main 创建 `chore/release-vX.Y.Z`。不要把无关工作带入版本提交。只准备版本或 PR 时在指定阶段结束，不执行后续发布操作。

1. 更新清单版本和 [CHANGELOG.md](../../../CHANGELOG.md)，标题必须单独一行为 `## X.Y.Z`。核对包名、公开发布设置和迁移说明。避免用会自动创建提交或标签的版本命令。
2. 按变更更新 README 和规则快照，必要时运行 `mise run rules`。执行 `mise run check:release` 并处理失败。只提交相关文件，保持 `dist/` 不入库。
3. 推送任务分支并创建或更新面向 main 的草稿 PR，报告变更、兼容性和门禁结果。用 `gh pr checks <编号> --watch` 等待，核对当前 PR 头提交上的 `release-check` 成功。没有检查记录或检查被跳过时查明原因。
4. 明确要求保留草稿时在此结束。**合并必须有用户对这一个 PR 的直接指令**。尚未获得时给出链接、检查结果并请求指令。获准后按需转为 Ready，用 `gh pr merge <编号> --merge --match-head-commit <已检查的完整SHA>` 合并。已有授权无需重复询问。记录合并提交，等待该提交在 main 上的 Package checks 通过。

## 3. 核对发布条件并触发

核实仓库公开、GitHub 环境 `npm` 限制为标签 `v*`、标签仅管理员可创建且禁止修改和删除。已有设置直接复用。若需变更权限，先核实授权。使用 GitHub 托管 runner 和 OIDC，不配置长期 npm token。

常规 OIDC 发版复用有效信任，无需本地 npm 登录。仅在首次初始化或修复信任时按[首次启用说明](../../../docs/release.md#首次启用-trusted-publishing)操作。

1. 首发先说明本地只暂存临时清单，npm 会公开 `0.0.0-stage`，正式包由标签触发 Actions 发布。核对已有授权、账号、占位版本接口和 `npm stage list`。已有占位或暂存项时不要重复创建。
2. 需要暂存时记录 `0.0.0-bootstrap` 的 ID 和标签 `bootstrap`。**不要批准它，也不要提前撤销**。撤销唯一暂存项可能导致包名消失。保留到第 6 步。
3. 绑定或核对 `jxsylar/eslint-config`、`publish.yml`、环境 `npm` 和直接发布权限。登录、绑定和撤销可能分别要求 2FA。每次说明验证用途，由用户在浏览器完成。页面失效时取消旧请求，核对状态后只重试未完成的操作。不要输出验证链接或凭据。

推送标签将公开发布。仅准备、演练或未获发布授权时停在推送前。用户已明确要求发布该版本时沿用授权。推送前完成以下核对。

1. `git fetch --prune origin`，固定已核准的 main 提交完整 SHA。核对它在 `git rev-list --first-parent origin/main` 中，读取该提交的清单、变更记录与工作流，确认版本、包名和目标一致。若 main 前移，不要自动改为发布新提交。
2. 再查目标版本状态，若远端标签或 npm 版本已出现，按第 1 步恢复。只存在本地标签时先核对目标和来源，冲突时停止，不覆盖、不删除。
3. 设置已核准的版本号 `version` 和完整提交 `sha`，执行[正式发布](../../../docs/release.md#正式发布)中的标签命令。创建或校验失败时停止。若推送结果不明，重新查询远端和 npm，不盲目重推。

## 4. 跟踪和恢复

通过状态脚本核对远端标签指向已确认的提交。查找本标签的 push 运行，核对 `headSha` 与提交或附注标签对象匹配。若尚未显示，短暂等待并重查，禁止重推标签。

```bash
gh run list -R jxsylar/eslint-config --workflow publish.yml --event push --limit 100 --json databaseId,headBranch,headSha,status,conclusion,url
```

选取 `headBranch` 与标签、`headSha` 与目标都匹配的 `databaseId` 作为 `run_id`。

```bash
gh run watch "${run_id:?}" -R jxsylar/eslint-config --exit-status
```

核对 `prepare` 和 `publish` 的实际结果，跳过不算发布。失败或中断后先核对 npm 和发布日志。若版本已存在、发布成功或日志显示 npm 已接收归档并正在处理，进入第 5 步。即使随后作业失败也不要重发。

仅在确认发布失败、npm 未接收该版本、错误可恢复且已有发布授权时，修复原因后对原运行执行一次 `gh run rerun <运行ID> --failed`。归档过期则重跑整个原运行。仍失败时报告原因。源码有误时保留旧标签并走新版本，不在本地运行 `npm publish` 或 `mise run publish`。

## 5. 验证正式版本

执行[发布后验收](../../../docs/release.md#发布后验收)。元数据、`latest` 和归档可能先后可用。查询仍显示占位版、版本或归档暂时返回 404 时，按手册限时重查失败的步骤。超时则报告进度并保留标签和暂存项。核对归档摘要、签名、来源提交及独立消费者结果。只清理本次临时目录。版本已存在但验收未通过时，报告“已发布，尚未完成验收”。

## 6. 完成发布收尾

完整发版验收通过后执行[发布收尾](../../../docs/release.md#发布收尾)。仅查询、复核历史版本、演练或准备 PR 时不执行这些写操作。

1. 首发时核对 `latest` 和本次临时暂存项的 ID、包名、版本及标签，只对匹配项执行 `npm stage reject`。复查暂存列表和正式版本。保留公开占位版本，常规发版跳过此步。
2. 仅当主检出干净、当前在本次发布分支或 main 且 main 未被其他工作树占用时，切到 main 并用 `git pull --prune --ff-only origin main` 同步。确认 HEAD 与 origin/main 一致且包含发布提交，复核 `git branch --merged main` 后运行 `git delete-merged-branches`。用户指定分支时仅对已合入的目标用 `git branch -d`。条件不符或分支分叉时保留现场并报告，不强制切换或删除。
3. 按[远端清理步骤](../../../docs/release.md#清理发布-pr-的远端源分支)删除本次已合入 main 的同仓库 PR 源分支。用 PR 的 `headRefOid` 校验合入关系并限定删除时的远端 SHA。已删除则跳过，分支有新提交、受保护或仍有其他打开的 PR 使用时保留。执行 `git fetch --prune origin` 并复核远端引用。

返回版本、PR、提交、标签、Actions 和 npm 链接、门禁及验收结果、本地 main 和清理结果。收尾受阻时继续独立可做的步骤，说明剩余事项。恢复时只补未完成的操作，不重发。
