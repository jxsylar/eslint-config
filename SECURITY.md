# @jxsylar/eslint-config 安全指南

## 安全审查

代码审阅和安全审查均使用简体中文回复。沿着消费者加载配置、ESLint 读取项目、脚本生成和安装 tarball 的过程检查本次变更。严重程度和报告格式见[代码审阅指南](./docs/code-review.md)。

### 配置与插件加载

- 修改 [src/index.ts](./src/index.ts)、[src/configs/react.ts](./src/configs/react.ts)、[package.json](./package.json) 或 [pnpm-lock.yaml](./pnpm-lock.yaml) 时，核对插件来源、依赖解析、安装脚本和模块顶层行为。React 规则通过预设启用，但入口静态导入了 React 配置模块。检查默认消费者加载包时是否也会触发新增的文件读写、子进程或网络请求。
- 修改 [src/configs/base.ts](./src/configs/base.ts) 的预设、覆盖顺序或忽略模式时，对比受影响文件的最终规则。用 [tests/config.test.ts](./tests/config.test.ts) 中的普通源码和忽略路径样例核对范围。检查直接 `eval`、字符串定时器和 `Function` 构造器在 JS 与 TS 中是否仍有对应诊断。将反例作为文本交给 ESLint，避免执行样例中的动态代码。

### 类型服务和文件范围

修改 [基础预设](./src/configs/base.ts) 的 `files`、`ignores` 或 `projectService` 时，核对调用方工作目录、解析后的根目录和匹配的 TypeScript 项目。预设不设置 `tsconfigRootDir`，由 typescript-eslint [推断解析根目录](./README.md#注意事项)。验证导入预设后切换目录的场景，并检查消费者显式指定的根目录是否生效。

核对仅启用 `configs.base` 的文件不会启动类型服务。类型服务可能读取所属项目的其他文件，显式传入一个文件并不能限定全部读取范围。

若变更扩大项目搜索范围，询问新增读取是否符合消费者意图。可在临时目录中用相邻的两个合成项目验证选中的 `tsconfig.json`，检查是否意外加载另一项目，或在诊断中泄露其源码。不要用真实私有项目作为复现数据。

### 生成、测试与打包

| 触发变更 | 核对的边界和证据 |
| --- | --- |
| [scripts/rules.mjs](./scripts/rules.mjs) 的输出路径或内容 | 当前脚本相对工作目录写入 `RULES.md`。检查调用目录、写入目标和生成内容，避免覆盖无关文件或把本机路径、环境信息写入分发文档。 |
| [tests/config.test.ts](./tests/config.test.ts) 或 [scripts/test-tarball.mjs](./scripts/test-tarball.mjs) 的路径、复制或清理逻辑 | 跟踪 `mkdtempSync` 创建的目录。确认写入与递归删除只作用于本次测试创建的内容，失败时也能清理。调用者提供的 tarball 是复制来源，不能成为清理目标。 |
| [scripts/test-tarball.mjs](./scripts/test-tarball.mjs) 的安装、命令执行或错误输出 | 核对子进程的命令、参数数组和工作目录，避免将外部路径拼入 shell 命令。确认[隔离检查](./scripts/check-isolation.mjs)在消费者目录执行。`pnpm install --prefer-offline` 仍可能联网。使用本地构建并已核对来源的包，检查安装失败时收集的输出是否含敏感信息。 |
| [package.json](./package.json) 的 `files`、`publishConfig`、打包脚本或分发方式 | 对照实际 tarball 文件列表，检查 `dist`、包元数据及随包文档，排除本地配置、凭据和测试数据。核对[发布权限](./docs/release.md#github-发布权限)、标签来源和归档摘要，确保只有发布作业申请 `id-token: write`。 |

### 阻塞与证据处理

已确认的安全漏洞或数据丢失风险按 CRITICAL 阻止合并。发现此类问题或疑似密钥泄露时，停止受影响的操作并立即告知用户。不要为确认泄露而读取或输出密钥值。对无法确认的访问权限、安装行为或文件范围，列出待核实的问题、可能影响和缺少的证据。

报告可提供仓库相对路径与行号、规则 ID、依赖版本、合成样例、退出码和脱敏后的最小诊断。移除令牌、认证地址、个人目录和私有源码，避免粘贴完整环境、安装日志或消费者配置。
