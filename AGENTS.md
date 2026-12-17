# 项目开发规范

- 固定使用本包的 JS/TS 中等严格规范。可选 React 规则只启用在需要 React 的消费者项目。
- 类型已知时使用具体类型或泛型；未知数据使用 unknown，经类型守卫或运行时验证后访问。禁止显式 any、普通类型断言、非空断言；联合类型 switch 必须穷举。
- 记录本轮实际新增或修改并仍然存在的 JS、JSX、TS、TSX、MJS、CJS、MTS、CTS 文件。只传具体路径运行 `pnpm exec eslint -- <路径...>`，跳过纯删除。路径含空格时加引号，新增文件无需 git add。
- TS 类型感知检查可能加载所属项目；仍只传本轮文件。自动修复使用 `pnpm exec eslint --fix -- <路径...>`，存在用户原有改动的文件优先局部手工修改。
- `package.json` 每个脚本只执行一个操作，禁止用 `&&` 串联或直接、间接调用 mise。由 `mise.toml` 调用包脚本并编排任务，本地和 CI 统一使用 `mise run <任务>`。
- 共享规范变更后运行 `mise run rules` 更新 RULES.md，运行 `mise run check:release` 验证完整门禁。它包含 `mise run check`（类型检查、ESLint、清理构建和覆盖率测试），四项覆盖率均不得低于 80%。
- 用 `mise run check:package` 单独验证 npm 和 pnpm 的打包内容及独立消费者。完整门禁已包含此任务。
- 准备、执行、恢复或核验 npm 发版时使用项目 Skill [`$release-eslint-config`](./.agents/skills/release-eslint-config/SKILL.md)。按[发布流程](./docs/release.md#正式发布)从 main 创建版本标签，推送标签会触发 GitHub Actions 公开发布。
- 单函数经典圈复杂度超过 15 时必须修复。重构优先简化业务逻辑、减少嵌套、合并重复分支，避免仅为降低指标拆分函数。

## 代码审阅指南

报告发现前，请阅读[代码审阅指南](./docs/code-review.md)和[安全审查指南](./SECURITY.md)。
