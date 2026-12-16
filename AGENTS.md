# 项目开发规范

- 固定使用本包的 JS/TS 中等严格规范。可选 React 规则只启用在需要 React 的消费者项目。
- 类型已知时使用具体类型或泛型；未知数据使用 unknown，经类型守卫或运行时验证后访问。禁止显式 any、普通类型断言、非空断言；联合类型 switch 必须穷举。
- 记录本轮实际新增或修改并仍然存在的 JS、JSX、TS、TSX、MJS、CJS、MTS、CTS 文件。只传具体路径运行 `pnpm exec eslint -- <路径...>`，跳过纯删除。路径含空格时加引号，新增文件无需 git add。
- TS 类型感知检查可能加载所属项目；仍只传本轮文件。自动修复使用 `pnpm exec eslint --fix -- <路径...>`，存在用户原有改动的文件优先局部手工修改。
- 共享规范变更后执行 `pnpm build`、`pnpm typecheck`、`pnpm lint` 和 `pnpm test:coverage`，更新 RULES.md。四项覆盖率均不得低于 80%。
- 验证 pnpm pack 生成的 tarball 在独立消费者项目可用。
- 仓库保持 GitHub Private，暂不发布 npm。
- 单函数经典圈复杂度超过 15 时必须修复。重构优先简化业务逻辑、减少嵌套、合并重复分支，避免仅为降低指标拆分函数。

## 代码审阅指南

报告发现前，请阅读[代码审阅指南](./docs/code-review.md)和[安全审查指南](./SECURITY.md)。
