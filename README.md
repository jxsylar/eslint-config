# @jxsylar/eslint-config

适用于 JavaScript、TypeScript 和 React 的 ESLint Flat Config，提供中等严格的代码质量检查、类型感知检查及 ESLint Stylistic 格式规则。

**Agent 新建、修改或排查 ESLint 配置前，请先读已安装版本的 [llms.txt](./llms.txt)**。可将 [Agent 接入指引](#agent-接入)加入消费项目的 `AGENTS.md`。

[安装](#安装) · [选择配置](#使用) · [TypeScript 项目配置](#typescript-项目配置) · [检查与修复](#文件检查与修复) · [局部覆盖](#追加规则与局部覆盖) · [规则清单](./RULES.md)

## 环境要求

| 工具 | 版本 |
| --- | --- |
| Node.js | ≥ 24.0.0 |
| ESLint | ≥ 10.0.0 < 11 |
| TypeScript | ≥ 5.9.3 < 6.1 |

本包仅提供 ESM 入口，使用 `import` 和 ESLint Flat Config。可检查 CommonJS 源文件（`.cjs`、`.cts`）。不支持用 `require()` 加载本包，也不支持旧版 `.eslintrc`。

**暂不支持 TypeScript 7。** 类型感知检查依赖 `typescript-eslint`，支持 TypeScript 5.9.3 和 6.0.x。已有 TypeScript 7 的项目直接安装可能出现 `ERESOLVE`，请先确认版本兼容，不要强制跳过 peer 依赖检查。

## 安装

沿用项目已有的包管理器，选择一条命令。若已安装符合[环境要求](#环境要求)的 ESLint 或 TypeScript，可从命令中省略对应依赖，保留现有版本。

| 包管理器 | 安装命令 |
| --- | --- |
| npm | `npm install -D @jxsylar/eslint-config eslint@10 typescript@6.0` |
| pnpm | `pnpm add -D @jxsylar/eslint-config eslint@10 typescript@6.0` |

消费项目提供 ESLint 和 TypeScript。本包通过 `dependencies` 安装预设、插件和解析器所需的依赖。只有在消费项目的配置中直接导入其他包时，才需要将它们列为项目的直接依赖，例如[组合第三方预设](#组合第三方预设)中的 `typescript-eslint`。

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
import { defineConfig } from '@jxsylar/eslint-config';

export default defineConfig();
```

纯 JavaScript 项目可直接[检查文件](#文件检查与修复)。检查 TS 或 TSX 前，先确认下面的项目配置。

### TypeScript 项目配置

默认启用类型感知检查。已有项目请沿用自己的 `tsconfig.json`，确认它收录了待检查的文件，包括测试和工具脚本。新建的 TypeScript 项目可在根目录使用以下最小配置，按实际目录调整 `include`。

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

如果出现 `was not found by the project service`，先检查文件归属。调整 `rootDir` 不会把文件加入 TS 项目。确需排除的独立脚本可[局部关闭类型感知检查](#组合第三方预设)。

### React

以下两个示例都要求项目已配置 React 和 JSX。使用 TSX 时，确认已安装与 React 匹配的 `@types/react`，并在所属 `tsconfig.json` 中配置 `compilerOptions.jsx`。若采用自动 JSX 运行时，可设为 `"react-jsx"`。已有框架项目沿用框架配置。

<!-- consumer:react -->
```js
// 修改配置前请查阅 node_modules/@jxsylar/eslint-config/llms.txt
import { defineConfig } from '@jxsylar/eslint-config';

export default defineConfig({ react: true });
```

### React + Vite

在[React 配置](#react)的基础上启用 Fast Refresh 检查。

<!-- consumer:vite -->
```js
// 修改配置前请查阅 node_modules/@jxsylar/eslint-config/llms.txt
import { defineConfig } from '@jxsylar/eslint-config';

export default defineConfig({ react: { vite: true } });
```

配置完成后，按[文件检查与修复](#文件检查与修复)验证实际生效的规则。

## 配置接口

| 参数 | 类型 | 默认值 | 说明 |
| --- | --- | --- | --- |
| react | boolean 或 ReactOptions | false | 启用 React 规则，ReactOptions 的 vite 默认为 false |
| rootDir | string | process.cwd() | TypeScript 的 `tsconfigRootDir`，支持绝对路径和相对于当前工作目录的路径 |
| environment | browser、node、mixed | mixed | 全局变量环境 |
| ignores | string[] | [] | 追加全局忽略路径 |

支持导出 `ConfigOptions` 和 `ReactOptions` 类型。

## 规则集

| 场景 | 启用规则数 |
| --- | ---: |
| JavaScript | 144 |
| TypeScript | 169 |
| React + JavaScript | 216 |
| React + TypeScript | 242 |
| React + TypeScript + Vite | 243 |

基础规则集包含 ESLint `recommended`、typescript-eslint `recommendedTypeChecked` 和 ESLint Stylistic。React 扩展采用 ESLint React 的 `recommended` / `recommended-type-checked` 及 React Hooks 的 `recommended`。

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

以下检查均为 Error。JavaScript 使用 ESLint 核心规则，TypeScript 使用对应的扩展规则，避免重复报告。

| 检查内容 | JavaScript | TypeScript（`@typescript-eslint/` 前缀） |
| --- | --- | --- |
| 禁止向定时器传入字符串代码 | `no-implied-eval` | `no-implied-eval` |
| 禁止通过 `Function` 构造器生成函数 | `no-new-func` | `no-implied-eval` |
| 禁止无作用的表达式语句 | `no-unused-expressions` | `no-unused-expressions` |
| 抛出异常时使用 Error 对象 | `no-throw-literal` | `only-throw-error` |
| 使用 Error 对象作为 Promise 拒绝原因 | `prefer-promise-reject-errors` | `prefer-promise-reject-errors` |

### TypeScript 关键规则

下表规则均为 `@typescript-eslint/` 前缀的 Error 级别规则。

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

本包的 `defineConfig(options)` 返回 Flat Config 数组。用数组展开或 ESLint 官方的 `defineConfig` 组合配置，把项目规则放在共享配置之后。不要直接修改返回对象，也不要把 `rules`、`overrides` 或第二个配置参数传给本包的函数。TypeScript 会拒绝这些调用，JavaScript 会忽略这些额外输入。

### 追加规则与局部覆盖

以下示例适用于 React 项目。将本包的函数命名为 `shared`，保留 `defineConfig` 给 ESLint。整个项目启用 `no-console`，经典圈复杂度上限调整为 20。只有测试目录的 TS 文件放宽显式 `any` 与 `void` 的限制，只有 `src/Rows.jsx` 关闭数组下标作为 key 的告警。

<!-- consumer:overrides -->
```js
import { defineConfig } from 'eslint/config';
import { defineConfig as shared } from '@jxsylar/eslint-config';

export default defineConfig(
  shared({ react: true }),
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

### Monorepo 分包配置

从仓库根目录执行 ESLint，两个子项目各自的 `tsconfig.json` 收录自己的 TS 文件。下面只为 `packages/web` 和 `packages/api` 配置共享规则。Web 启用 React 和 Vite，API 使用 Node 环境。

<!-- consumer:monorepo -->
```js
import { defineConfig } from 'eslint/config';
import { defineConfig as shared } from '@jxsylar/eslint-config';

export default defineConfig(
  {
    basePath: 'packages/web',
    extends: [
      shared({ environment: 'browser', react: { vite: true }, ignores: ['tmp/**'] }),
    ],
  },
  {
    basePath: 'packages/api',
    extends: [shared({ environment: 'node' })],
    rules: { 'no-console': 'warn' },
  },
);
```

`basePath` 让路径和忽略模式相对各子项目生效，只有 Web 忽略 `tmp/`。本包的 `ignores` 追加到全局忽略项，单靠外层 `files` 无法把它限制在子目录内。`rootDir` 仅用于 TS 项目解析，不能代替 `basePath` 或 `files`。

### 注册项目插件

可用数组展开保留已有的 Flat Config 配置对象。下例只在 `scripts/` 中用团队规则替换 `no-debugger`，其他目录保留原规则。

<!-- consumer:plugin -->
```js
import { defineConfig } from '@jxsylar/eslint-config';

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
  ...defineConfig({ environment: 'node' }),
  {
    files: ['scripts/**/*.js'],
    plugins: { team },
    rules: { 'no-debugger': 'off', 'team/no-debug': 'error' },
  },
];
```

覆盖已经启用的插件规则时只写规则 ID。对同一文件用相同的命名空间注册不同的插件对象，ESLint 会拒绝加载配置。

### 组合第三方预设

对于未被 `tsconfig.json` 收录的独立工具脚本，可以只检查语法和不依赖类型的规则。只设 `projectService: false` 会让依赖类型信息的规则无法运行，使用 `disableTypeChecked` 可同时关闭这些规则。

下例直接导入 `typescript-eslint`，请在消费项目中安装与本包版本范围一致的依赖。使用 npm 时执行 `npm install -D 'typescript-eslint@~8.76.0'`，使用 pnpm 时执行 `pnpm add -D 'typescript-eslint@~8.76.0'`。

<!-- consumer:preset -->
```js
import { defineConfig } from 'eslint/config';
import { defineConfig as shared } from '@jxsylar/eslint-config';
import ts from 'typescript-eslint';

export default defineConfig(
  shared({ environment: 'node' }),
  {
    files: ['tools/**/*.ts'],
    extends: [ts.configs.disableTypeChecked],
  },
);
```

按[文件检查与修复](#文件检查与修复)对比 `tools/job.ts` 和 `src/app.ts`。前者应关闭 `@typescript-eslint/no-floating-promises`，后者应保留该规则。

## 注意事项

- 建议启用 TypeScript `strict`，并独立运行类型检查。文件归属见 [TypeScript 项目配置](#typescript-项目配置)。
- 检查 `Promise.resolve()` 等调用时，TypeScript 需要能解析 `Promise` 构造器。若出现 `TS2585`，请确认 `target` 或 `lib` 包含 ES2015 或更高版本的 Promise 声明。
- 类型感知检查会加载文件所属的 TypeScript 项目，Monorepo 可从根目录执行或通过 `rootDir` 指定项目目录。
- `mixed` 环境中，任意层级的 `scripts/`、`tools/`、`server/` 目录和文件名匹配 `*.server.*`、`*.config.*` 的代码使用 Node 全局变量，包括 JSX 和 TSX。标记后可以有多段后缀，例如 `app.server.test.js` 和 `app.config.dev.mjs`。即使路径同时包含 `src/` 也不会加入浏览器全局变量。其余 `src/` 下的模块使用浏览器全局变量。CJS 和 CTS 使用 CommonJS 全局变量。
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

- **安装时报 `ERESOLVE`**　先对照[环境要求](#环境要求)和[安装](#安装)检查 ESLint 与 TypeScript 的版本。可用 `npm ls @jxsylar/eslint-config eslint typescript` 或 `pnpm list @jxsylar/eslint-config eslint typescript` 查看已安装版本。
- **加载时报 `ERR_PACKAGE_PATH_NOT_EXPORTED`**　请从包名导入 `defineConfig`，避免 `require()` 或直接导入 `dist` 内的文件。
- **找不到 TypeScript 项目**　按 [TypeScript 项目配置](#typescript-项目配置)检查文件归属，再核对执行目录和 `rootDir`。
- **导入类型时报 `TS2792`**　若 TypeScript 5.9 使用了 `classic` 模块解析，请按项目运行环境选择支持包导出的模块解析方式。Node.js 项目可参考上面的 `NodeNext` 示例。
- **TSX 报 `TS2875` 或 `TS7026`**　检查 [React 和 JSX 配置](#react)，确认类型检查能解析 JSX 运行时和元素类型。
- **规则覆盖没有生效**　按[文件检查与修复](#文件检查与修复)查看最终配置，再对照[追加规则与局部覆盖](#追加规则与局部覆盖)核对匹配范围和配置顺序。

## 许可证

[MIT](./LICENSE)
