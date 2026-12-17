# 变更记录

## 0.1.0（未发布）

首个版本，面向 npm 公共 registry。

### 共享配置

- 提供 JS 和 TS 的 ESLint Flat Config，可选启用 React 与 Vite 规则。单函数经典圈复杂度上限为 15，条件赋值、动态代码执行、Promise 和异常处理等检查见[规则清单](./RULES.md)。
- `mixed` 环境按目录和文件名识别 Node.js 文件，嵌套在 `src` 下的服务端代码不继承浏览器全局变量。
- 支持 Node.js 24 及以上、ESLint 10、TypeScript 5.9.3 和 6.0.x。TypeScript 7 暂不支持。

### 配置与分发

- 提供 ESM 入口和类型声明。各次调用生成的配置隔离可变数据，共用 ESLint 插件与解析器实例。
- 提供 [消费者配置导航](./llms.txt)、局部覆盖、Monorepo、插件和预设组合示例。
- 打包前自动编译，按文件清单分发。发布门禁校验五种场景的规则级别和参数，并在独立项目中验证 npm、pnpm 安装结果。
