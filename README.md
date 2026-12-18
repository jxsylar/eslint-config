# @jxsylar/eslint-config

适用于 JavaScript、TypeScript 和 React 的 ESLint Flat Config，提供中等严格的代码质量检查、类型感知检查及 ESLint Stylistic 格式规则。

**Agent 新建、修改或排查 ESLint 配置前，请先读已安装版本的 [llms.txt](./llms.txt)**。可将 [Agent 接入指引](#agent-接入)加入消费项目的 `AGENTS.md`。

[安装](#安装) · [选择配置](#使用) · [TypeScript 项目配置](#typescript-项目配置) · [检查与修复](#文件检查与修复) · [局部覆盖](#追加规则与局部覆盖) · [规则清单](./RULES.md)

## 环境要求

| 工具 | 版本 |
| --- | --- |
| Node.js | ≥ 24.0.0 |
| ESLint | ≥ 10.0.0 < 11 |
| 项目编译器（TS 项目） | TypeScript 5.9.3、6.0.x 或 7.0.x |

本包仅提供 ESM 入口，使用 `import` 和 ESLint Flat Config。可检查 CommonJS 源文件（`.cjs`、`.cts`）。不支持用 `require()` 加载本包，也不支持旧版 `.eslintrc`。

**TypeScript 7 项目可直接接入。** 项目的 `tsc` 继续使用项目安装的版本。本包随附 TypeScript 6.0.3、`typescript-eslint` 和 ESLint React 插件，所有项目的类型感知规则都使用包内的 TS 6.0.3。无需额外安装 TS 6、设置别名或跳过 peer 检查。

遇到 TS 6 无法解析的语法或项目配置时，ESLint 仍可能报解析错误。版本间类型推断差异（例如 TS 7 对模板字面量类型中 Unicode 码点的处理）也可能导致误报或漏报。请用项目自己的 `tsc --noEmit` 独立验证类型。

## 安装

沿用项目的包管理器和编译器。已有 ESLint 10 时可省略 `eslint@10`。纯 JS 项目无需安装 TypeScript。

| 包管理器 | 已有 TypeScript 或纯 JS | 新建 TS 7 项目 |
| --- | --- | --- |
| npm | `npm install -D @jxsylar/eslint-config eslint@10` | `npm install -D @jxsylar/eslint-config eslint@10 typescript@7` |
| pnpm | `pnpm add -D @jxsylar/eslint-config eslint@10` | `pnpm add -D @jxsylar/eslint-config eslint@10 typescript@7` |

消费项目提供 ESLint。本包负责解析器和插件，配置中直接导入的其他第三方包仍由项目安装。如果原来仅为本包设置了 TypeScript 别名或覆盖项，升级后可以恢复项目的常规编译器依赖。先确认没有其他工具依赖这些设置。

### Agent 接入

安装不会自动修改项目的协作说明。需要 Agent 持续遵循本包配置约定时，可将以下内容合并到消费项目的 `AGENTS.md`。Monorepo 请按实际安装位置调整路径。

```md
## ESLint

- 新建、修改或排查 ESLint 配置前，先读 `node_modules/@jxsylar/eslint-config/llms.txt`。
- 按任务查阅同目录的 `README.md` 和 `RULES.md`，核对目标文件、所属 `tsconfig.json` 和规则 ID。
- 沿用项目的包管理器，保留已有配置，将项目规则追加在共享配置之后。
- 修改配置后，选一个不应受影响的文件作对照。比较它与目标文件的最终配置，再对两个文件运行 ESLint。
```

## 使用

新项目在根目录创建 `eslint.config.mjs`，从下面的基础、React、React + Vite 示例中选一个。已有 ESLint 配置时，按[消费者最佳实践](#消费者最佳实践)合并，保留项目原有的插件和局部规则。

### JavaScript / TypeScript

<!-- consumer:base -->
```js
// 修改配置前请查阅 node_modules/@jxsylar/eslint-config/llms.txt
import { defineConfig } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(configs.moderate);
```

纯 JavaScript 项目可直接[检查文件](#文件检查与修复)。检查 TS 或 TSX 前，先确认下面的项目配置。

### TypeScript 项目配置

`configs.moderate` 默认对 TS 系列文件启用类型感知检查。已有项目请沿用自己的 `tsconfig.json`，确认它收录了待检查的文件，包括测试和工具脚本。新建的 TypeScript 项目可在根目录使用以下最小配置，按实际目录调整 `include`。

```json
{
  "compilerOptions": {
    "strict": true,
    "target": "ES2022",
    "module": "NodeNext",
    "noEmit": true
  },
  "include": ["src", "tests"]
}
```

如果出现 `was not found by the project service`，先检查文件归属。调整 `tsconfigRootDir` 不会把文件加入 TS 项目。如果工具脚本不在项目中，可以[限定类型感知检查范围](#限定类型感知检查范围)。

### React

以下两个示例都要求项目已配置 React 和 JSX。使用 TSX 时，确认已安装与 React 匹配的 `@types/react`，并在所属 `tsconfig.json` 中配置 `compilerOptions.jsx`。若采用自动 JSX 运行时，可设为 `"react-jsx"`。已有框架项目沿用框架配置。

<!-- consumer:react -->
```js
// 修改配置前请查阅 node_modules/@jxsylar/eslint-config/llms.txt
import { defineConfig } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(configs.moderate, configs.react);
```

### React + Vite

在[React 配置](#react)的基础上启用 Fast Refresh 检查。

<!-- consumer:vite -->
```js
// 修改配置前请查阅 node_modules/@jxsylar/eslint-config/llms.txt
import { defineConfig } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(configs.moderate, configs.react, configs.vite);
```

配置完成后，按[文件检查与修复](#文件检查与修复)验证实际生效的规则。

## 配置接口

从 `eslint/config` 导入 `defineConfig`，从本包导入 `configs`。各预设都是原生 ESLint Flat Config 数组，可直接传给 `defineConfig` 或放进配置块的 `extends`。默认导出也是 `configs.moderate` 对应的配置数组。

| 预设 | 适用范围 | 组合方式 |
| --- | --- | --- |
| `configs.moderate` | 默认中等严格规范，覆盖 JS、TS 和格式 | 等价于 `base` + `typeChecked` |
| `configs.base` | JS、TS 语法、代码质量、格式和默认全局变量 | 独立使用时不加载类型服务 |
| `configs.typeChecked` | TS、TSX、MTS、CTS 的类型服务和类型感知规则 | 在 `base` 后按需追加，保留已有的模块类型和无关规则覆盖项 |
| `configs.react` | 完整 React 规则，含 Hooks 和 TS 类型感知规则 | 在 `moderate` 后追加，等价于 `reactBase` + `reactTypeChecked` |
| `configs.reactBase` | 不依赖类型信息的 React 与 Hooks 规则 | 在 `base` 后追加 |
| `configs.reactTypeChecked` | React 的 TS 类型感知规则 | 需要 `reactBase` 注册的插件，与 `typeChecked` 在相同文件范围启用 |
| `configs.vite` | React Fast Refresh | 在 React 预设后追加 |

### 从旧版迁移

本版移除了包内的 `defineConfig`、`ConfigOptions` 和 `ReactOptions`。保留已有的 ESLint 配置对象和覆盖顺序，把旧调用换成上面的预设。需要类型标注时使用 `eslint` 导出的 `Linter.Config[]`。

| 旧用法 | 原生 Flat Config 写法 |
| --- | --- |
| 本包的 `defineConfig()` | `defineConfig(configs.moderate)`，函数来自 `eslint/config` |
| `react: true` 或 `react: { vite: true }` | 追加 `configs.react`，使用 Vite 时再追加 `configs.vite` |
| `ignores` | 从 `eslint/config` 导入 `globalIgnores`，追加 `globalIgnores(['generated/**'])` |
| `rootDir` | 通常可省略。若要固定到 ESLint 配置文件所在目录，在 TS 配置块中将 `languageOptions.parserOptions.tsconfigRootDir` 设为 `import.meta.dirname` |
| `environment` | 默认保留按路径区分的混合环境。用 `files` 和 `languageOptions.globals` 调整，见 [Monorepo 示例](#monorepo-分包配置) |
| 局部关闭类型感知检查 | 从 `configs.base` 开始，用 `files`、`ignores` 和 `extends` 指定需要类型信息的范围 |

## 规则集

| 场景 | 启用规则数 |
| --- | ---: |
| JavaScript | 144 |
| TypeScript | 169 |
| React + JavaScript | 216 |
| React + TypeScript | 242 |
| React + TypeScript + Vite | 243 |

上表以 `configs.moderate` 为基础。它组合 ESLint `recommended`、typescript-eslint `recommended`、ESLint Stylistic 以及本包的规则。类型感知层只引入 `recommendedTypeCheckedOnly` 中的类型规则及对应的核心规则禁用项，并应用本包的类型规则。React 扩展使用 ESLint React 和 React Hooks 的推荐规则，另在 TS 文件上检查条件渲染。

完整规则及错误级别见 [RULES.md](./RULES.md)。

### 代码风格

| 规则 | 要求 |
| --- | --- |
| 引号 | 字符串优先单引号，允许为减少转义使用双引号；JSX 属性使用双引号 |
| 分号 | 语句必须使用分号 |
| 缩进 | 2 个空格 |
| 大括号 | 1TBS 风格，代码块内容按行书写 |
| TypeScript 对象类型字面量 | 单行最多 2 个成员，超过时 `--fix` 会将每个成员单独放一行 |
| 尾随逗号 | 多行对象、数组等结构使用尾随逗号 |
| 箭头函数 | 参数括号必须保留 |
| 换行符 | LF |
| 空格 | 运算符、类型标注及其他语法结构按 Stylistic 规则检查 |

### JS/TS 关键规则

| 规则 | 级别 | 要求 |
| --- | --- | --- |
| `complexity` | Error | classic 圈复杂度上限为 15，React 继承该规则 |
| `curly` | Error | if、else、for、while 等控制语句必须使用大括号 |
| `eqeqeq` | Error | 必须使用 `===` 和 `!==`，包括 null 比较 |
| `no-cond-assign` | Error | 禁止在条件中赋值（`always`），额外的括号也不能豁免 |
| `array-callback-return` | Error | `map`、`filter` 等回调必须返回值，禁止空 `return`，不检查 `forEach` 的返回值 |
| `no-eval` | Error | 禁止直接或间接使用 `eval` |
| `no-extend-native` | Error | 禁止扩展内置对象的原型 |
| `no-promise-executor-return` | Warn | Promise 构造器会忽略执行器的返回值，使用代码块调用 `resolve` 或 `reject` |
| `guard-for-in` | Warn | 使用 `for...in` 时用 `if` 过滤继承属性，也可改用 `Object.keys()` 遍历自有可枚举属性 |
| `prefer-const` | Error | 不重新赋值的变量使用 const |
| `no-var` | Error | 禁止使用 var |
| `no-unused-vars` | Error | 禁止未使用的局部变量和导入；有意保留的参数及 catch 参数可使用下划线前缀 |

同时判断 null 和 undefined 时使用显式比较：

```ts
value === null || value === undefined;
```

在 `configs.moderate` 中，以下检查均为 Error。JavaScript 使用 ESLint 核心规则，TypeScript 使用对应的扩展规则，避免重复报告。

| 检查内容 | JavaScript | TypeScript（`@typescript-eslint/` 前缀） |
| --- | --- | --- |
| 禁止向定时器传入字符串代码 | `no-implied-eval` | `no-implied-eval` |
| 禁止通过 `Function` 构造器生成函数 | `no-new-func` | `no-implied-eval` |
| 禁止无作用的表达式语句 | `no-unused-expressions` | `no-unused-expressions` |
| 抛出异常时使用 Error 对象 | `no-throw-literal` | `only-throw-error` |
| 使用 Error 对象作为 Promise 拒绝原因 | `prefer-promise-reject-errors` | `prefer-promise-reject-errors` |

### TypeScript 关键规则

下表为 `configs.moderate` 的部分 `@typescript-eslint/` 错误规则。前三项在 `configs.base` 中也会执行，后续各项需要 `configs.typeChecked`。

| 规则 | 要求 |
| --- | --- |
| `no-explicit-any` | 禁止显式 any |
| `consistent-type-assertions` | 禁止普通类型断言，允许 as const |
| `no-non-null-assertion` | 禁止非空断言 |
| `switch-exhaustiveness-check` | switch 必须覆盖联合类型全部成员，default 不能替代遗漏分支 |
| `use-unknown-in-catch-callback-variable` | Promise 拒绝回调的错误参数使用 unknown |
| `no-unsafe-assignment` | 禁止不安全的 any 赋值 |
| `no-unsafe-argument` | 禁止不安全的 any 参数传递 |
| `no-unsafe-call` | 禁止不安全的 any 调用 |
| `no-unsafe-member-access` | 禁止不安全的 any 成员访问 |
| `no-unsafe-return` | 禁止不安全的 any 返回值 |
| `no-floating-promises` | 要求明确处理 Promise，单独使用 `void` 仍会报错（`ignoreVoid: false`） |
| `no-misused-promises` | 禁止在不支持 Promise 的位置使用异步结果 |
| `await-thenable` | 禁止 await 非 Thenable 值 |

需要等待结果时使用 `await`，也可以将 Promise 返回给调用方。后台任务应显式处理拒绝，例如给 `save()` 添加拒绝回调。

```ts
void save().catch((error: unknown) => {
  console.error(error);
});
```

类型已知时使用具体类型或泛型，类型未知时使用 unknown 并进行类型收窄。允许 `as const` 和 `satisfies`。

```ts
export function normalize(value: unknown) {
  if (typeof value === 'string') {
    return value.trim();
  }
  return '';
}
```

### React 关键规则

| 规则 | 级别 | 检查内容 |
| --- | --- | --- |
| `react-hooks/rules-of-hooks` | Error | Hooks 调用规范 |
| `react-hooks/exhaustive-deps` | Warn | Hooks 依赖完整性 |
| `react-hooks/immutability` | Error | State 和 Props 不可变性 |
| `react-hooks/set-state-in-render` | Error | 渲染期间的不当状态更新 |
| `react-hooks/set-state-in-effect` | Error | Effect 中不必要的同步状态更新 |
| `@eslint-react/no-missing-key` | Error | 列表元素缺少 key |
| `@eslint-react/no-array-index-key` | Warn | 使用数组下标作为 key |
| `@eslint-react/no-nested-component-definitions` | Error | 渲染期间嵌套定义组件 |
| `@eslint-react/no-leaked-conditional-rendering` | Error | TS/TSX 中可能产生意外输出的条件渲染 |
| `@eslint-react/web-api-no-leaked-interval` | Warn | 定时器未清理 |
| `@eslint-react/web-api-no-leaked-event-listener` | Warn | 事件监听器未清理 |
| `react-refresh/only-export-components` | Error | 启用 Vite 时检查 Fast Refresh 兼容性 |

## 圈复杂度检查

基础配置对 JS、JSX、MJS、CJS、TS、TSX、MTS、CTS 启用 ESLint 原生规则 `complexity: ['error', { max: 15, variant: 'classic' }]`。函数从 1 条路径起算。条件判断、循环、非 default 的 switch case、catch、三元表达式、短路逻辑、可选链和默认参数等会增加路径数。单函数 CC 为 15 时允许通过，从 16 起报 Error。详见 [ESLint complexity](https://eslint.org/docs/latest/rules/complexity)。

## 消费者最佳实践

保留项目自己的 `eslint.config.mjs`。把共享预设放在项目覆盖项之前，避免直接修改预设对象。项目若只为原有预设安装了 `typescript-eslint`，替换对应配置后可移除该依赖。避免在同一文件上重复注册不同实例的同名插件。

### 追加规则与局部覆盖

以下示例适用于 React 项目。整个项目启用 `no-console`，经典圈复杂度上限调整为 20。只有测试目录的 TS 文件放宽显式 `any` 与 `void` 的限制，只有 `src/Rows.jsx` 关闭数组下标作为 key 的告警。

<!-- consumer:overrides -->
```js
import { defineConfig } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(
  configs.moderate,
  configs.react,
  {
    rules: {
      'no-console': 'error',
      'complexity': ['error', { max: 20, variant: 'classic' }],
    },
  },
  {
    files: ['tests/**/*.{ts,tsx,mts,cts}'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-floating-promises': ['error', { ignoreVoid: true }],
    },
  },
  {
    files: ['src/Rows.jsx'],
    rules: { '@eslint-react/no-array-index-key': 'off' },
  },
);
```

- 多个配置块命中同一文件时，后面的同名规则优先。仅写 `complexity: 'warn'` 会保留前面的阈值。提供新参数时，请写全需要保留的选项，例如 `'@stylistic/quotes': ['error', 'double', { avoidEscape: true }]`。
- 按 [RULES.md](./RULES.md) 中对应语言的规则 ID 覆盖。TS 的未使用变量检查由 `@typescript-eslint/no-unused-vars` 负责，关闭 `no-unused-vars` 对它无效。
- `ignoreVoid: true` 允许显式丢弃 Promise，仍需自行处理拒绝。测试以外的代码保留本包的严格检查。

### 用 no-restricted-imports 限制客户端导入

本包默认不启用 [`no-restricted-imports`](https://eslint.org/docs/latest/rules/no-restricted-imports)。下例禁止 `src/client/` 下的客户端代码从 `@/server` 及其子路径静态导入或再导出运行时值。TypeScript 仍可通过 `import type` 和 `export type` 共享类型。

<!-- consumer:restricted-imports -->
```js
import { defineConfig } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(
  configs.moderate,
  {
    files: ['src/client/**/*.{js,jsx,mjs,ts,tsx,mts}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [{
          group: ['@/server', '@/server/**'],
          allowTypeImports: true,
          message: '请通过 API 访问服务端，导入类型请使用 import type。',
        }],
      }],
    },
  },
);
```

按项目目录调整 `files`，按源码中的导入路径调整 `group`。例如，`src/client/app.ts` 中的 `import { query } from '@/server/db'` 会报错。即使 `../server/db` 指向同一文件，这个相对路径也不会命中上述模式。该规则不检查动态 `import()` 或 `require()` 调用。

### Monorepo 分包配置

从仓库根目录执行 ESLint，两个子项目各自的 `tsconfig.json` 收录自己的 TS 文件。Web 启用 React 和 Vite。API 示例只调整两个全局变量，允许读取 `process` 并禁止使用 `document`。

<!-- consumer:monorepo -->
```js
import { defineConfig, globalIgnores } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(
  globalIgnores(['packages/web/tmp/**']),
  {
    basePath: 'packages/web',
    extends: [configs.moderate, configs.react, configs.vite],
  },
  {
    basePath: 'packages/api',
    extends: [configs.moderate],
    languageOptions: {
      globals: { document: 'off', process: 'readonly' },
    },
    rules: { 'no-console': 'warn' },
  },
);
```

`basePath` 让配置块内的路径相对子目录生效。这里的全局忽略只匹配 Web 的 `tmp/`。ESLint 会合并全局变量，切换为纯 Node 环境时要显式关闭此前启用的浏览器变量。如果需要完整的环境列表，可在消费项目安装 `globals`，将 `globals.browser` 的键映射到 `'off'`，再展开 `globals.nodeBuiltin`。

### 注册项目插件

可用数组展开保留已有的 Flat Config 配置对象。下例只在 `scripts/` 中用团队规则替换 `no-debugger`，其他目录保留原规则。

<!-- consumer:plugin -->
```js
import { configs } from '@jxsylar/eslint-config';

const team = {
  rules: {
    'no-debug': {
      create(context) {
        return {
          DebuggerStatement(node) {
            context.report({ node, message: '提交前请移除 debugger' });
          },
        };
      },
    },
  },
};

export default [
  ...configs.moderate,
  {
    files: ['scripts/**/*.js'],
    plugins: { team },
    rules: { 'no-debugger': 'off', 'team/no-debug': 'error' },
  },
];
```

覆盖已经启用的插件规则时只写规则 ID。对同一文件用相同的命名空间注册不同的插件对象，ESLint 会拒绝加载配置。

### 限定类型感知检查范围

当 ESLint 还需要检查未纳入 TS 项目的脚本时，先对所有代码应用 `configs.base`，再用原生 `files` 和 `ignores` 限制类型感知预设。这个示例用于 React 项目，普通 TS 项目可以去掉 `configs.reactBase` 和 `configs.reactTypeChecked`。

<!-- consumer:preset -->
```js
import { defineConfig } from 'eslint/config';
import { configs } from '@jxsylar/eslint-config';

export default defineConfig(
  configs.base,
  configs.reactBase,
  {
    files: ['src/**', 'tests/**'],
    ignores: ['**/fixtures/**'],
    extends: [configs.typeChecked, configs.reactTypeChecked],
  },
);
```

`src/app.ts` 会检查未处理的 Promise，`tools/job.ts` 和 `src/fixtures/job.ts` 仍检查显式 `any` 和格式。普通 JS 文件不会启动 TS 类型服务。这里的 `ignores` 只限制当前配置块，完全跳过文件请用 `globalIgnores()`。

需要自定义范围时，直接使用上面的分层组合。若先应用 `configs.moderate` 或 `configs.react`，后续配置块的 `ignores` 不会撤销先前启用的规则。单独设置 `projectService: false` 也会使已启用的类型感知规则缺少类型信息。

## 注意事项

- 建议启用 TypeScript `strict`，并独立运行类型检查。文件归属见 [TypeScript 项目配置](#typescript-项目配置)。
- 检查 `Promise.resolve()` 等调用时，TypeScript 需要能解析 `Promise` 构造器。若出现 `TS2585`，请确认 `target` 或 `lib` 包含 ES2015 或更高版本的 Promise 声明。
- 类型感知预设只启用 `projectService`，由 typescript-eslint 推断解析根目录。能识别 ESLint 配置文件时使用其所在目录，未识别到时使用当前工作目录。一般无需配置 `tsconfigRootDir`。若解析器提示有多个候选根目录，可按[迁移指南](#从旧版迁移)显式指定。
- 默认混合环境中，任意层级的 `scripts/`、`tools/`、`server/` 目录和文件名匹配 `*.server.*`、`*.config.*` 的代码使用 Node 全局变量，包括 JSX 和 TSX。标记后可以有多段后缀，例如 `app.server.test.js` 和 `app.config.dev.mjs`。即使路径同时包含 `src/` 也不会加入浏览器全局变量。其余 `src/` 下的模块使用浏览器全局变量。CJS 和 CTS 使用 CommonJS 全局变量。
- 默认忽略 dist、build、coverage、.next 和 .nuxt 等目录。
- 格式规则支持 ESLint 自动修复。长表达式换行、部分代码风格及类型错误需要手动调整。

## 文件检查与修复

从项目根目录运行，按已有包管理器选择一列。将 `src/app.ts` 换成实际文件，纯 JS 项目可用 `src/app.js`。路径含空格时加引号。

| 操作 | npm | pnpm |
| --- | --- | --- |
| 检查文件 | `npm exec -- eslint src/app.ts` | `pnpm exec eslint -- src/app.ts` |
| 查看最终配置 | `npm exec -- eslint --print-config src/app.ts` | `pnpm exec eslint --print-config src/app.ts` |
| 自动修复 | `npm exec -- eslint --fix src/app.ts` | `pnpm exec eslint --fix -- src/app.ts` |
| TypeScript 类型检查 | `npm exec -- tsc --noEmit` | `pnpm exec tsc --noEmit` |

首次接入时，可在临时的 `src/app.ts` 中写入 `export const enabled = (flag: number) => flag == 1;`。检查应报 `eqeqeq`，将 `==` 改为 `===` 后该错误应消失。若出现解析错误，先修复[项目配置](#typescript-项目配置)。

修改局部规则后，对目标文件和一个不应受影响的文件分别运行 `--print-config`，核对插件、规则 ID、级别和参数，再对两个文件实际运行 ESLint。被忽略的文件不会得到正常的配置对象。Agent 日常检查只传本次新增或修改且仍存在的文件，跳过已删除文件。

## 常见问题

- **安装时报 `ERESOLVE`**　用 `npm ls @jxsylar/eslint-config eslint typescript typescript-eslint` 或 `pnpm why typescript` 确认冲突来源。检查旧版共享配置和项目直接依赖的插件是否要求 TS 6。项目根目录的 TS 7 和本包内部的 TS 6 可同时存在。
- **加载时报 `ERR_PACKAGE_PATH_NOT_EXPORTED`**　请从包名导入 `configs`，从 `eslint/config` 导入 `defineConfig`，避免 `require()` 或直接导入 `dist` 内的文件。
- **找不到 TypeScript 项目**　按 [TypeScript 项目配置](#typescript-项目配置)检查文件归属，再核对执行目录和 `tsconfigRootDir`。
- **导入类型时报 `TS2792`**　若 TypeScript 5.9 使用了 `classic` 模块解析，请按项目运行环境选择支持包导出的模块解析方式。Node.js 项目可参考上面的 `NodeNext` 示例。
- **TSX 报 `TS2875` 或 `TS7026`**　检查 [React 和 JSX 配置](#react)，确认类型检查能解析 JSX 运行时和元素类型。
- **规则覆盖没有生效**　按[文件检查与修复](#文件检查与修复)查看最终配置，再对照[追加规则与局部覆盖](#追加规则与局部覆盖)核对匹配范围和配置顺序。

## 许可证

[MIT](./LICENSE)
