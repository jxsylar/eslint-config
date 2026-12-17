# npm 发布与验收

目标包为 `@jxsylar/eslint-config`，正式分发渠道为 npm 公共 registry。当前仍保留 `private: true` 和私有仓库。以下验收可在开发分支执行，无须发布权限。

## 日常开发

本地和 CI 都从 [mise 任务](../mise.toml) 进入。`package.json` 中的每个脚本只执行一个操作，不调用 mise。任务顺序、运行时选择和失败中止由 mise 管理。打包检查还需要 Bash、`mktemp` 和 `tar`。

首次在仓库根目录安装工具、最低支持版本的 Node.js 和项目依赖，然后运行日常检查。

```bash
mise install
mise install node@24.0.0
mise run setup
mise run check
```

`check` 依次检查类型、清理并编译、运行 ESLint、执行 Vitest。覆盖率以 [vitest.config.ts](../vitest.config.ts) 的 `src/**/*.ts` 为准，行、语句、分支、函数四项各自至少 80%。任意一项不足即失败。

单独构建用 `mise run build`。用 `mise run check:rules` 重新构建并检查规则清单。有意调整规则时，用 `mise run rules` 重新构建并生成 [RULES.md](../RULES.md)，审阅差异并同步 [README](../README.md#规则集)。

## 发布门禁

```bash
mise run check:release
```

本地和 [GitHub Actions](../.github/workflows/check.yml) 共用此命令。PR、推送到 main 和手动运行工作流均只做检查。门禁依次完成以下步骤，任何一步失败都会停止后续步骤。

1. 按冻结锁文件安装依赖，运行 `mise run check`。
2. 进入 `mise run check:package`，清理 `dist/`，执行 `npm pack` 并核对文件清单。从构建结果计算五种配置，逐项比较 RULES.md 的级别与规则参数和 README 的启用数量。用 npm 在独立项目安装并验证该包。
3. 模拟过期 JS 残留，执行 `pnpm pack`，再次核对文件清单，确保只包含预期 JS、声明、许可证、元数据和消费者文档。用 pnpm 在当前版本和最低版本（Node 24.0.0、ESLint 10.0.0、TypeScript 5.9.3）下分别安装并验证同一份产物。

三套独立消费者都校验依赖、公开导出、类型、文档导航和七个 README 示例。示例前的 `consumer:` 标记由 [验收脚本](../scripts/test-tarball.mjs) 读取。临时包与消费者目录在验收结束后清理。

原生 `npm pack` 和 `pnpm pack` 通过 `prepack` 自动运行一次 TypeScript 编译，无需安装 mise。`dist/` 始终留在 Git 忽略列表，分发文件由 [package.json](../package.json) 的 `files` 逐项指定。单独打包不会执行完整门禁。

## 版本与发布来源

- [package.json](../package.json) 是包版本来源，正式标签为 `v<版本号>`。已分发的同名同版本内容不得替换。
- 修复文档或兼容性问题可提升补丁版本。新增默认关闭的能力可提升次版本。新增默认 Error、收紧阈值、删除接口或提高最低运行环境要求按不兼容变更处理。0.x 阶段提升次版本并记录迁移方法，1.0 起提升主版本。
- 每次升级插件或预设都要审阅规则差异。锁文件只固定维护仓库的依赖，消费者按包声明的范围解析。

## 最终发布

仅在获得该版本的公开与发布授权后执行。确认 npm scope 权限和发布身份，完成仓库公开、移除 `private` 及同步仓库协作约定。首发时将[变更记录](../CHANGELOG.md)中的候选标题改为 `## 0.1.0`。这些修改需进入 main 后再创建正式标签 `v0.1.0`。

从干净检出同步主分支和标签，检出目标标签，在仓库根目录运行 `mise run publish`。任务先执行[发布来源检查](../scripts/check-publish.mjs)，拒绝私有标记、非稳定版本、未提交改动、标签与 HEAD 不符、过期的远端跟踪引用、非 main 第一父链提交或未转正的变更记录。

来源检查通过后，任务运行完整的 `check:release`，仅在成功后为本次 `npm publish` 设置 `RELEASE_CHECKS_PASSED=1`。原生 `prepublishOnly` 会检查此标记并复核发布来源。该标记用于防止误操作。直接发布已有 tarball 或禁用生命周期脚本会绕过检查。

发布完成后，从公共 registry 在空白项目安装指定版本，复核 ESM 导入、类型检查和 ESLint 诊断。
