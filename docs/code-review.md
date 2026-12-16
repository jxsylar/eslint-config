# 代码审阅指南

代码审阅和安全审查均使用简体中文回复。保留规则 ID、文件路径和命令原文。报告发现前同时阅读[安全审查指南](../SECURITY.md)。

## 从消费者的行为判断影响

先确定变更影响的文件路径、扩展名和 `defineConfig()` 选项。对比变更前后的最终配置与实际诊断，说明哪类消费者会新增报错、漏报、重复报告或无法加载配置。

| 变更入口 | 重点核对 |
| --- | --- |
| [src/index.ts](../src/index.ts)、[src/types.ts](../src/types.ts) | `ConfigOptions`、`ReactOptions` 的类型与运行时默认值一致。无参调用保留基础配置，消费者仍可在返回的 Flat Config 后追加覆盖项。 |
| [src/configs/base.ts](../src/configs/base.ts) 的文件匹配与环境 | 对受影响的 JS、JSX、MJS、CJS、TS、TSX、MTS、CTS 检查最终匹配。默认 `mixed` 下分别核对浏览器源码、服务端目录、脚本和配置文件。检查 CJS/CTS 的 CommonJS 语义，以及自定义 `ignores` 是否保留默认忽略项。 |
| [src/configs/base.ts](../src/configs/base.ts) 的规则与预设 | 检查合并顺序、级别和选项。TS 使用类型服务，避免核心规则与 TS 扩展重复报告。重点检查显式 `any`、类型断言、非空断言、联合类型穷举和 Promise 拒绝处理。仅看启用数量无法发现 `ignoreVoid` 或 `no-cond-assign` 参数回退。 |
| [src/configs/react.ts](../src/configs/react.ts) | 比较关闭 React、`react: true` 和 `react: { vite: true }`。JSX 与 TSX 都应继承基础规则。核对重叠的 Hooks 诊断是否只保留一份，Fast Refresh 仅在启用 Vite 时生效。 |
| [package.json](../package.json)、[tsconfig.build.json](../tsconfig.build.json)、[pnpm-lock.yaml](../pnpm-lock.yaml) | 核对 ESM 入口、声明文件和实际打包内容。依赖或预设升级时检查 Node、ESLint 和 TypeScript 的支持范围，以及消费者是否会依赖仅在开发仓安装的包。 |

## 按变更选择验证证据

只读审阅优先核对已有结果。不要为审阅改写工作区、执行自动修复或重新生成文件。以下构建、生成和打包步骤供核对提交者的结果，或在允许写入的独立环境中复现。

- 修改**规则、选项或文件范围**时，查看 [tests/config.test.ts](../tests/config.test.ts)。用 `calculateConfigForFile` 核对受影响路径的最终配置，用实际正反例核对规则 ID、级别和重复诊断。解析失败不能算作规则命中。涉及自动修复时检查修复后的代码和再次检查的结果。经典圈复杂度应在 15 通过、16 报错。
- 对**日常源码改动**，按 [AGENTS.md](../AGENTS.md) 只把本轮新增或修改且仍存在的代码文件传给 ESLint。例如仅修改基础配置和对应测试时，运行 `mise exec -- pnpm exec eslint -- src/configs/base.ts tests/config.test.ts`。[eslint.config.mjs](../eslint.config.mjs) 加载 `dist/index.js`，核对构建产物是否对应本次源码。
- 修改**共享规范**时，核对 [mise.toml](../mise.toml) 中 `mise run check` 的结果。它依次执行 `pnpm typecheck`、`pnpm build`、`pnpm lint` 和 `pnpm test:coverage`。[vitest.config.ts](../vitest.config.ts) 要求行、语句、分支、函数覆盖率各不低于 80%。构建后另用 `mise exec -- pnpm rules` 生成 [RULES.md](../RULES.md)，核对 [scripts/rules.mjs](../scripts/rules.mjs) 展开的五种配置及 [README.md](../README.md) 中的数量、选项和示例。
- 修改**共享配置、依赖或打包方式**时，核对 `mise exec -- pnpm pack` 生成的同一份新 tarball 在独立消费者中的结果。按 [README 开发命令](../README.md#开发命令) 分别验证当前版本与 `--minimum` 组合，使用实际生成的文件名。[scripts/test-tarball.mjs](../scripts/test-tarball.mjs) 检查安装版本和部分 JS、TS、React 诊断。若修改类型导出，还应确认消费者能导入这些类型并通过编译。
- **仅改文档**时，核对命令、链接、规则名和适用范围，无需重跑构建与消费者验收。

## 报告发现

按严重程度排序。每项给出 **级别、文件和行号、触发条件、实际与预期行为、对消费者或系统的影响**。附最小复现或可定位的证据，指出修复方向或应补的测试。区分本次引入的问题与已有问题。

| 级别 | 处理方式 |
| --- | --- |
| CRITICAL | 已确认的安全漏洞或数据丢失风险必须阻止合并，按安全审查指南处理。 |
| HIGH | 明确缺陷或重大质量问题应在合并前修复，例如受支持的消费者无法加载配置，或受检文件被意外整体忽略。 |
| MEDIUM | 说明值得修复的可维护性问题或潜在风险，以及受影响的范围。 |
| LOW | 标明可选的小幅改进，避免将个人风格偏好列为阻塞项。 |

证据不足时单列待确认问题，写明缺少的条件和验证方法。没有可操作的问题时明确写出“未发现可操作的问题”。无论有无发现，都应列出实际运行的检查及结果、未运行的相关检查及原因，并说明对结论的影响。
