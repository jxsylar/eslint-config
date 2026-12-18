# 变更记录

## 0.2.0

- **不兼容变更**　移除本包的 `defineConfig`、`ConfigOptions` 和 `ReactOptions`。默认预设 `configs.moderate` 保留原有中等严格规范。
- **格式规则收紧**　`@stylistic/list-style` 限制 TypeScript 对象类型字面量单行最多 2 个成员。超过时可用 `eslint --fix` 自动换行。
- 提供七个原生 Flat Config 预设。可用 `files`、`ignores` 和 `extends` [限定类型感知检查范围](./README.md#限定类型感知检查范围)，在独立脚本中保留语法和格式检查。
- TypeScript 7 项目可保留自己的编译器。本包随附 TS 6.0.3 和依赖它的解析器及插件，类型感知检查使用包内版本。ESLint 仍由消费项目提供。

### 从 0.1.0 迁移

升级共享配置包后，保留项目的 ESLint 10 和 TypeScript。若旧配置只调用了 `defineConfig()`，将 `eslint.config.mjs` 简化为以下一行即可。

```js
export { default } from '@jxsylar/eslint-config';
```

有自定义配置时，从 `eslint/config` 导入 `defineConfig`，把共享预设放在项目自己的规则之前。以启用 React、Vite 并忽略生成文件的项目为例。

**迁移前**

```js
import { defineConfig } from '@jxsylar/eslint-config';

export default defineConfig({
  react: { vite: true },
  ignores: ['generated/**'],
});
```

**迁移后**

```js
import { defineConfig, globalIgnores } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(
  configs.moderate,
  configs.react,
  configs.vite,
  globalIgnores(['generated/**']),
);
```

| 旧配置 | 迁移方式 |
| --- | --- |
| `react: true` 或 `react: { vite: false }` | 在 `configs.moderate` 后追加 `configs.react`，省略 `configs.vite`。非 React 项目省略这两个预设。 |
| `environment` | 默认保留 `mixed`。用 `files` 和 `languageOptions.globals` 指定环境。ESLint 会合并全局变量，切换环境时将不再需要的变量设为 `'off'`，见 [Monorepo 示例](./README.md#monorepo-分包配置)。 |
| `rootDir` | 默认可省略，由 typescript-eslint 推断。若要固定到配置文件所在目录，将 TS 配置块的 `languageOptions.parserOptions.tsconfigRootDir` 设为 `import.meta.dirname`。若原来传入相对路径，需保留相对工作目录的语义时，用 `node:path` 的 `resolve('packages/web')` 等方式转换。 |
| `ConfigOptions`、`ReactOptions` | 删除旧选项类型及对应的选项对象。需要标注配置数组时，从 `eslint` 导入类型 `Linter`，使用 `Linter.Config[]`。 |

若旧配置用 `ts.configs.disableTypeChecked` 跳过独立脚本的类型检查，移除该配置块，改用 `configs.base`，再通过 `files` 和 `extends` 仅对纳入 `tsconfig.json` 的文件追加 `configs.typeChecked`。React 项目同样拆分为 `configs.reactBase` 和 `configs.reactTypeChecked`，见[限定类型感知检查范围](./README.md#限定类型感知检查范围)。

若仅为上述旧配置安装了 `typescript-eslint`，删除对应的导入和直接依赖。切换到 TypeScript 7 前，确认其他工具不再依赖旧的编译器别名或版本覆盖，再移除这些设置。

迁移后，用项目的 `eslint --print-config <文件路径>` 核对实际规则，再运行原有的 lint 和类型检查命令。

## 0.1.0

首个版本，面向 npm 公共 registry。

### 共享配置

- 提供 JS 和 TS 的 ESLint Flat Config，可选启用 React 与 Vite 规则。单函数经典圈复杂度上限为 15，条件赋值、动态代码执行、Promise 和异常处理等检查见[规则清单](./RULES.md)。
- `mixed` 环境按目录和文件名识别 Node.js 文件，嵌套在 `src` 下的服务端代码不继承浏览器全局变量。
- 支持 Node.js 24 及以上、ESLint 10、TypeScript 5.9.3 和 6.0.x。TypeScript 7 暂不支持。

### 配置与分发

- 提供 ESM 入口和类型声明。各次调用生成的配置隔离可变数据，共用 ESLint 插件与解析器实例。
- 提供 [消费者配置导航](./llms.txt)、局部覆盖、Monorepo、插件和预设组合示例。
- 打包前自动编译，按文件清单分发。发布门禁校验五种场景的规则级别和参数，并在独立项目中验证 npm、pnpm 安装结果。
