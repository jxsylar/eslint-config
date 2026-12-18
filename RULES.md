# 实际生效规则清单

调整消费项目的规则前，请先读 [配置导航](./llms.txt) 和 [追加规则与局部覆盖](./README.md#追加规则与局部覆盖)。

本清单以 `configs.moderate` 为基础，React 列追加 `configs.react`，Vite 列再追加 `configs.vite`。使用自定义覆盖项时，请用 `eslint --print-config <文件路径>` 查看目标文件的最终配置。

各场景启用规则数量：144 / 169 / 216 / 242 / 243（按表格列顺序）。

团队额外规范见 README.md。关闭的重复 React Hooks 规则显示为 off。

| 规则 | JS | TS | React JS | React TS | React TS + Vite |
| --- | --- | --- | --- | --- | --- |
| `@eslint-react/dom-no-dangerously-set-innerhtml` | — | — | warn | warn | warn |
| `@eslint-react/dom-no-dangerously-set-innerhtml-with-children` | — | — | error | error | error |
| `@eslint-react/dom-no-find-dom-node` | — | — | error | error | error |
| `@eslint-react/dom-no-flush-sync` | — | — | error | error | error |
| `@eslint-react/dom-no-hydrate` | — | — | error | error | error |
| `@eslint-react/dom-no-render` | — | — | error | error | error |
| `@eslint-react/dom-no-render-return-value` | — | — | error | error | error |
| `@eslint-react/dom-no-script-url` | — | — | warn | warn | warn |
| `@eslint-react/dom-no-unsafe-iframe-sandbox` | — | — | warn | warn | warn |
| `@eslint-react/dom-no-use-form-state` | — | — | error | error | error |
| `@eslint-react/dom-no-void-elements-with-children` | — | — | error | error | error |
| `@eslint-react/jsx-no-children-prop` | — | — | warn | warn | warn |
| `@eslint-react/jsx-no-children-prop-with-children` | — | — | error | error | error |
| `@eslint-react/jsx-no-comment-textnodes` | — | — | warn | warn | warn |
| `@eslint-react/jsx-no-key-after-spread` | — | — | error | error | error |
| `@eslint-react/jsx-no-leaked-dollar` | — | — | warn | warn | warn |
| `@eslint-react/jsx-no-leaked-semicolon` | — | — | warn | warn | warn |
| `@eslint-react/jsx-no-namespace` | — | — | error | error | error |
| `@eslint-react/naming-convention-context-name` | — | — | warn | warn | warn |
| `@eslint-react/naming-convention-id-name` | — | — | warn | warn | warn |
| `@eslint-react/naming-convention-ref-name` | — | — | warn | warn | warn |
| `@eslint-react/no-access-state-in-setstate` | — | — | error | error | error |
| `@eslint-react/no-array-index-key` | — | — | warn | warn | warn |
| `@eslint-react/no-children-count` | — | — | warn | warn | warn |
| `@eslint-react/no-children-for-each` | — | — | warn | warn | warn |
| `@eslint-react/no-children-map` | — | — | warn | warn | warn |
| `@eslint-react/no-children-only` | — | — | warn | warn | warn |
| `@eslint-react/no-children-to-array` | — | — | warn | warn | warn |
| `@eslint-react/no-clone-element` | — | — | warn | warn | warn |
| `@eslint-react/no-component-will-mount` | — | — | error | error | error |
| `@eslint-react/no-component-will-receive-props` | — | — | error | error | error |
| `@eslint-react/no-component-will-update` | — | — | error | error | error |
| `@eslint-react/no-context-provider` | — | — | warn | warn | warn |
| `@eslint-react/no-create-ref` | — | — | error | error | error |
| `@eslint-react/no-direct-mutation-state` | — | — | error | error | error |
| `@eslint-react/no-forward-ref` | — | — | warn | warn | warn |
| `@eslint-react/no-leaked-conditional-rendering` | — | — | — | error | error |
| `@eslint-react/no-missing-key` | — | — | error | error | error |
| `@eslint-react/no-nested-component-definitions` | — | — | error | error | error |
| `@eslint-react/no-nested-lazy-component-declarations` | — | — | error | error | error |
| `@eslint-react/no-set-state-in-component-did-mount` | — | — | warn | warn | warn |
| `@eslint-react/no-set-state-in-component-did-update` | — | — | warn | warn | warn |
| `@eslint-react/no-set-state-in-component-will-update` | — | — | warn | warn | warn |
| `@eslint-react/no-unnecessary-use-prefix` | — | — | warn | warn | warn |
| `@eslint-react/no-unsafe-component-will-mount` | — | — | warn | warn | warn |
| `@eslint-react/no-unsafe-component-will-receive-props` | — | — | warn | warn | warn |
| `@eslint-react/no-unsafe-component-will-update` | — | — | warn | warn | warn |
| `@eslint-react/no-unused-class-component-members` | — | — | warn | warn | warn |
| `@eslint-react/no-use-context` | — | — | warn | warn | warn |
| `@eslint-react/rsc-function-definition` | — | — | error | error | error |
| `@eslint-react/use-state` | — | — | warn | warn | warn |
| `@eslint-react/web-api-no-leaked-event-listener` | — | — | warn | warn | warn |
| `@eslint-react/web-api-no-leaked-fetch` | — | — | warn | warn | warn |
| `@eslint-react/web-api-no-leaked-intersection-observer` | — | — | warn | warn | warn |
| `@eslint-react/web-api-no-leaked-interval` | — | — | warn | warn | warn |
| `@eslint-react/web-api-no-leaked-resize-observer` | — | — | warn | warn | warn |
| `@eslint-react/web-api-no-leaked-timeout` | — | — | warn | warn | warn |
| `@stylistic/arrow-parens` | error | error | error | error | error |
| `@stylistic/arrow-spacing` | error | error | error | error | error |
| `@stylistic/block-spacing` | error | error | error | error | error |
| `@stylistic/brace-style` | error | error | error | error | error |
| `@stylistic/comma-dangle` | error | error | error | error | error |
| `@stylistic/comma-spacing` | error | error | error | error | error |
| `@stylistic/comma-style` | error | error | error | error | error |
| `@stylistic/computed-property-spacing` | error | error | error | error | error |
| `@stylistic/dot-location` | error | error | error | error | error |
| `@stylistic/eol-last` | error | error | error | error | error |
| `@stylistic/generator-star-spacing` | error | error | error | error | error |
| `@stylistic/indent` | error | error | error | error | error |
| `@stylistic/indent-binary-ops` | error | error | error | error | error |
| `@stylistic/jsx-closing-bracket-location` | error | error | error | error | error |
| `@stylistic/jsx-closing-tag-location` | error | error | error | error | error |
| `@stylistic/jsx-curly-brace-presence` | error | error | error | error | error |
| `@stylistic/jsx-curly-newline` | error | error | error | error | error |
| `@stylistic/jsx-curly-spacing` | error | error | error | error | error |
| `@stylistic/jsx-equals-spacing` | error | error | error | error | error |
| `@stylistic/jsx-first-prop-new-line` | error | error | error | error | error |
| `@stylistic/jsx-function-call-newline` | error | error | error | error | error |
| `@stylistic/jsx-indent-props` | error | error | error | error | error |
| `@stylistic/jsx-max-props-per-line` | error | error | error | error | error |
| `@stylistic/jsx-one-expression-per-line` | error | error | error | error | error |
| `@stylistic/jsx-quotes` | error | error | error | error | error |
| `@stylistic/jsx-tag-spacing` | error | error | error | error | error |
| `@stylistic/jsx-wrap-multilines` | error | error | error | error | error |
| `@stylistic/key-spacing` | error | error | error | error | error |
| `@stylistic/keyword-spacing` | error | error | error | error | error |
| `@stylistic/linebreak-style` | error | error | error | error | error |
| `@stylistic/lines-between-class-members` | error | error | error | error | error |
| `@stylistic/list-style` | error | error | error | error | error |
| `@stylistic/max-statements-per-line` | error | error | error | error | error |
| `@stylistic/member-delimiter-style` | error | error | error | error | error |
| `@stylistic/multiline-ternary` | error | error | error | error | error |
| `@stylistic/new-parens` | error | error | error | error | error |
| `@stylistic/no-extra-parens` | error | error | error | error | error |
| `@stylistic/no-floating-decimal` | error | error | error | error | error |
| `@stylistic/no-mixed-operators` | error | error | error | error | error |
| `@stylistic/no-mixed-spaces-and-tabs` | error | error | error | error | error |
| `@stylistic/no-multi-spaces` | error | error | error | error | error |
| `@stylistic/no-multiple-empty-lines` | error | error | error | error | error |
| `@stylistic/no-tabs` | error | error | error | error | error |
| `@stylistic/no-trailing-spaces` | error | error | error | error | error |
| `@stylistic/no-whitespace-before-property` | error | error | error | error | error |
| `@stylistic/operator-linebreak` | error | error | error | error | error |
| `@stylistic/padded-blocks` | error | error | error | error | error |
| `@stylistic/quote-props` | error | error | error | error | error |
| `@stylistic/quotes` | error | error | error | error | error |
| `@stylistic/rest-spread-spacing` | error | error | error | error | error |
| `@stylistic/semi` | error | error | error | error | error |
| `@stylistic/semi-spacing` | error | error | error | error | error |
| `@stylistic/space-before-blocks` | error | error | error | error | error |
| `@stylistic/space-before-function-paren` | error | error | error | error | error |
| `@stylistic/space-in-parens` | error | error | error | error | error |
| `@stylistic/space-infix-ops` | error | error | error | error | error |
| `@stylistic/space-unary-ops` | error | error | error | error | error |
| `@stylistic/spaced-comment` | error | error | error | error | error |
| `@stylistic/template-curly-spacing` | error | error | error | error | error |
| `@stylistic/template-tag-spacing` | error | error | error | error | error |
| `@stylistic/type-annotation-spacing` | error | error | error | error | error |
| `@stylistic/type-generic-spacing` | error | error | error | error | error |
| `@stylistic/type-named-tuple-spacing` | error | error | error | error | error |
| `@stylistic/wrap-iife` | error | error | error | error | error |
| `@stylistic/yield-star-spacing` | error | error | error | error | error |
| `@typescript-eslint/await-thenable` | — | error | — | error | error |
| `@typescript-eslint/ban-ts-comment` | — | error | — | error | error |
| `@typescript-eslint/consistent-type-assertions` | — | error | — | error | error |
| `@typescript-eslint/no-array-constructor` | — | error | — | error | error |
| `@typescript-eslint/no-array-delete` | — | error | — | error | error |
| `@typescript-eslint/no-base-to-string` | — | error | — | error | error |
| `@typescript-eslint/no-duplicate-enum-values` | — | error | — | error | error |
| `@typescript-eslint/no-duplicate-type-constituents` | — | error | — | error | error |
| `@typescript-eslint/no-empty-object-type` | — | error | — | error | error |
| `@typescript-eslint/no-explicit-any` | — | error | — | error | error |
| `@typescript-eslint/no-extra-non-null-assertion` | — | error | — | error | error |
| `@typescript-eslint/no-floating-promises` | — | error | — | error | error |
| `@typescript-eslint/no-for-in-array` | — | error | — | error | error |
| `@typescript-eslint/no-implied-eval` | — | error | — | error | error |
| `@typescript-eslint/no-misused-new` | — | error | — | error | error |
| `@typescript-eslint/no-misused-promises` | — | error | — | error | error |
| `@typescript-eslint/no-namespace` | — | error | — | error | error |
| `@typescript-eslint/no-non-null-asserted-optional-chain` | — | error | — | error | error |
| `@typescript-eslint/no-non-null-assertion` | — | error | — | error | error |
| `@typescript-eslint/no-redundant-type-constituents` | — | error | — | error | error |
| `@typescript-eslint/no-require-imports` | — | error | — | error | error |
| `@typescript-eslint/no-this-alias` | — | error | — | error | error |
| `@typescript-eslint/no-unnecessary-type-assertion` | — | error | — | error | error |
| `@typescript-eslint/no-unnecessary-type-constraint` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-argument` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-assignment` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-call` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-declaration-merging` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-enum-comparison` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-function-type` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-member-access` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-return` | — | error | — | error | error |
| `@typescript-eslint/no-unsafe-unary-minus` | — | error | — | error | error |
| `@typescript-eslint/no-unused-expressions` | — | error | — | error | error |
| `@typescript-eslint/no-unused-vars` | — | error | — | error | error |
| `@typescript-eslint/no-wrapper-object-types` | — | error | — | error | error |
| `@typescript-eslint/only-throw-error` | — | error | — | error | error |
| `@typescript-eslint/prefer-as-const` | — | error | — | error | error |
| `@typescript-eslint/prefer-namespace-keyword` | — | error | — | error | error |
| `@typescript-eslint/prefer-promise-reject-errors` | — | error | — | error | error |
| `@typescript-eslint/require-await` | — | error | — | error | error |
| `@typescript-eslint/restrict-plus-operands` | — | error | — | error | error |
| `@typescript-eslint/restrict-template-expressions` | — | error | — | error | error |
| `@typescript-eslint/switch-exhaustiveness-check` | — | error | — | error | error |
| `@typescript-eslint/triple-slash-reference` | — | error | — | error | error |
| `@typescript-eslint/unbound-method` | — | error | — | error | error |
| `@typescript-eslint/use-unknown-in-catch-callback-variable` | — | error | — | error | error |
| `array-callback-return` | error | error | error | error | error |
| `complexity` | error | error | error | error | error |
| `constructor-super` | error | off | error | off | off |
| `curly` | error | error | error | error | error |
| `eqeqeq` | error | error | error | error | error |
| `for-direction` | error | error | error | error | error |
| `getter-return` | error | off | error | off | off |
| `guard-for-in` | warn | warn | warn | warn | warn |
| `no-async-promise-executor` | error | error | error | error | error |
| `no-case-declarations` | error | error | error | error | error |
| `no-class-assign` | error | off | error | off | off |
| `no-compare-neg-zero` | error | error | error | error | error |
| `no-cond-assign` | error | error | error | error | error |
| `no-const-assign` | error | off | error | off | off |
| `no-constant-binary-expression` | error | error | error | error | error |
| `no-constant-condition` | error | error | error | error | error |
| `no-control-regex` | error | error | error | error | error |
| `no-debugger` | error | error | error | error | error |
| `no-delete-var` | error | error | error | error | error |
| `no-dupe-args` | error | off | error | off | off |
| `no-dupe-class-members` | error | off | error | off | off |
| `no-dupe-else-if` | error | error | error | error | error |
| `no-dupe-keys` | error | off | error | off | off |
| `no-duplicate-case` | error | error | error | error | error |
| `no-empty` | error | error | error | error | error |
| `no-empty-character-class` | error | error | error | error | error |
| `no-empty-pattern` | error | error | error | error | error |
| `no-empty-static-block` | error | error | error | error | error |
| `no-eval` | error | error | error | error | error |
| `no-ex-assign` | error | error | error | error | error |
| `no-extend-native` | error | error | error | error | error |
| `no-extra-boolean-cast` | error | error | error | error | error |
| `no-fallthrough` | error | error | error | error | error |
| `no-func-assign` | error | off | error | off | off |
| `no-global-assign` | error | error | error | error | error |
| `no-implied-eval` | error | off | error | off | off |
| `no-import-assign` | error | off | error | off | off |
| `no-invalid-regexp` | error | error | error | error | error |
| `no-irregular-whitespace` | error | error | error | error | error |
| `no-loss-of-precision` | error | error | error | error | error |
| `no-misleading-character-class` | error | error | error | error | error |
| `no-new-func` | error | — | error | — | — |
| `no-new-native-nonconstructor` | error | off | error | off | off |
| `no-nonoctal-decimal-escape` | error | error | error | error | error |
| `no-obj-calls` | error | off | error | off | off |
| `no-octal` | error | error | error | error | error |
| `no-promise-executor-return` | warn | warn | warn | warn | warn |
| `no-prototype-builtins` | error | error | error | error | error |
| `no-redeclare` | error | off | error | off | off |
| `no-regex-spaces` | error | error | error | error | error |
| `no-self-assign` | error | error | error | error | error |
| `no-setter-return` | error | off | error | off | off |
| `no-shadow-restricted-names` | error | error | error | error | error |
| `no-sparse-arrays` | error | error | error | error | error |
| `no-this-before-super` | error | off | error | off | off |
| `no-throw-literal` | error | off | error | off | off |
| `no-unassigned-vars` | error | error | error | error | error |
| `no-undef` | error | off | error | off | off |
| `no-unexpected-multiline` | error | error | error | error | error |
| `no-unreachable` | error | off | error | off | off |
| `no-unsafe-finally` | error | error | error | error | error |
| `no-unsafe-negation` | error | off | error | off | off |
| `no-unsafe-optional-chaining` | error | error | error | error | error |
| `no-unused-expressions` | error | off | error | off | off |
| `no-unused-labels` | error | error | error | error | error |
| `no-unused-private-class-members` | error | error | error | error | error |
| `no-unused-vars` | error | off | error | off | off |
| `no-useless-assignment` | error | error | error | error | error |
| `no-useless-backreference` | error | error | error | error | error |
| `no-useless-catch` | error | error | error | error | error |
| `no-useless-escape` | error | error | error | error | error |
| `no-var` | error | error | error | error | error |
| `no-with` | error | off | error | off | off |
| `prefer-const` | error | error | error | error | error |
| `prefer-promise-reject-errors` | error | off | error | off | off |
| `prefer-rest-params` | — | error | — | error | error |
| `prefer-spread` | — | error | — | error | error |
| `preserve-caught-error` | error | error | error | error | error |
| `react-hooks/config` | — | — | error | error | error |
| `react-hooks/error-boundaries` | — | — | error | error | error |
| `react-hooks/exhaustive-deps` | — | — | warn | warn | warn |
| `react-hooks/gating` | — | — | error | error | error |
| `react-hooks/globals` | — | — | error | error | error |
| `react-hooks/immutability` | — | — | error | error | error |
| `react-hooks/incompatible-library` | — | — | warn | warn | warn |
| `react-hooks/preserve-manual-memoization` | — | — | error | error | error |
| `react-hooks/purity` | — | — | error | error | error |
| `react-hooks/refs` | — | — | error | error | error |
| `react-hooks/rules-of-hooks` | — | — | error | error | error |
| `react-hooks/set-state-in-effect` | — | — | error | error | error |
| `react-hooks/set-state-in-render` | — | — | error | error | error |
| `react-hooks/static-components` | — | — | error | error | error |
| `react-hooks/unsupported-syntax` | — | — | error | error | error |
| `react-hooks/use-memo` | — | — | error | error | error |
| `react-refresh/only-export-components` | — | — | — | — | error |
| `require-yield` | error | error | error | error | error |
| `use-isnan` | error | error | error | error | error |
| `valid-typeof` | error | error | error | error | error |

## 规则参数

以下仅列出启用且带参数的规则。方括号中的场景使用相同参数，级别见上表。参数使用 JavaScript 数组表示，`Infinity` 表示没有上限。

```text
@eslint-react/use-state [React JS, React TS, React TS + Vite] [ {} ]
@stylistic/arrow-parens [JS, TS, React JS, React TS, React TS + Vite] [ 'always', { requireForBlockBody: true } ]
@stylistic/arrow-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { before: true, after: true } ]
@stylistic/block-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
@stylistic/brace-style [JS, TS, React JS, React TS, React TS + Vite] [ '1tbs', { allowSingleLine: false } ]
@stylistic/comma-dangle [JS, TS, React JS, React TS, React TS + Vite] [ 'always-multiline' ]
@stylistic/comma-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { before: false, after: true } ]
@stylistic/comma-style [JS, TS, React JS, React TS, React TS + Vite] [ 'last' ]
@stylistic/computed-property-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'never', { enforceForClassMembers: true } ]
@stylistic/dot-location [JS, TS, React JS, React TS, React TS + Vite] [ 'property' ]
@stylistic/eol-last [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
@stylistic/generator-star-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { before: false, after: true } ]
@stylistic/indent [JS, TS, React JS, React TS, React TS + Vite] [ 2, { SwitchCase: 1, VariableDeclarator: 1, outerIIFEBody: 1, assignmentOperator: 1, FunctionDeclaration: { parameters: 1, body: 1, returnType: 1 }, FunctionExpression: { parameters: 1, body: 1, returnType: 1 }, StaticBlock: { body: 1 }, CallExpression: { arguments: 1 }, MemberExpression: 1, ArrayExpression: 1, ObjectExpression: 1, ImportDeclaration: 1, flatTernaryExpressions: false, offsetTernaryExpressions: true, ignoredNodes: [ 'TSUnionType', 'TSIntersectionType' ], ignoreComments: false, tabLength: 2 } ]
@stylistic/indent-binary-ops [JS, TS, React JS, React TS, React TS + Vite] [ 2 ]
@stylistic/jsx-closing-bracket-location [JS, TS, React JS, React TS, React TS + Vite] [ 'tag-aligned' ]
@stylistic/jsx-closing-tag-location [JS, TS, React JS, React TS, React TS + Vite] [ 'tag-aligned' ]
@stylistic/jsx-curly-brace-presence [JS, TS, React JS, React TS, React TS + Vite] [ { props: 'never', children: 'never', propElementValues: 'always' } ]
@stylistic/jsx-curly-newline [JS, TS, React JS, React TS, React TS + Vite] [ 'consistent' ]
@stylistic/jsx-curly-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'never' ]
@stylistic/jsx-equals-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'never' ]
@stylistic/jsx-first-prop-new-line [JS, TS, React JS, React TS, React TS + Vite] [ 'multiline-multiprop' ]
@stylistic/jsx-function-call-newline [JS, TS, React JS, React TS, React TS + Vite] [ 'multiline' ]
@stylistic/jsx-indent-props [JS, TS, React JS, React TS, React TS + Vite] [ 2 ]
@stylistic/jsx-max-props-per-line [JS, TS, React JS, React TS, React TS + Vite] [ { maximum: 1, when: 'multiline' } ]
@stylistic/jsx-one-expression-per-line [JS, TS, React JS, React TS, React TS + Vite] [ { allow: 'single-child' } ]
@stylistic/jsx-quotes [JS, TS, React JS, React TS, React TS + Vite] [ 'prefer-double' ]
@stylistic/jsx-tag-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { closingSlash: 'never', beforeSelfClosing: 'always', afterOpening: 'never', beforeClosing: 'never' } ]
@stylistic/jsx-wrap-multilines [JS, TS, React JS, React TS, React TS + Vite] [ { declaration: 'parens-new-line', assignment: 'parens-new-line', return: 'parens-new-line', arrow: 'parens-new-line', condition: 'parens-new-line', logical: 'parens-new-line', prop: 'parens-new-line', propertyValue: 'parens-new-line' } ]
@stylistic/key-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { afterColon: true, beforeColon: false } ]
@stylistic/keyword-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { before: true, after: true, overrides: {} } ]
@stylistic/linebreak-style [JS, TS, React JS, React TS, React TS + Vite] [ 'unix' ]
@stylistic/lines-between-class-members [JS, TS, React JS, React TS, React TS + Vite] [ 'always', { exceptAfterOverload: true, exceptAfterSingleLine: true } ]
@stylistic/list-style [JS, TS, React JS, React TS, React TS + Vite] [ { empty: 'ignore', singleLine: { maxItems: Infinity }, multiLine: { minItems: 0 }, overrides: { TSTypeLiteral: { singleLine: { maxItems: 2 } } } } ]
@stylistic/max-statements-per-line [JS, TS, React JS, React TS, React TS + Vite] [ { max: 1 } ]
@stylistic/member-delimiter-style [JS, TS, React JS, React TS, React TS + Vite] [ { multiline: { delimiter: 'semi', requireLast: true }, singleline: { delimiter: 'semi', requireLast: false }, multilineDetection: 'brackets', overrides: { interface: { multiline: { delimiter: 'semi', requireLast: true } } } } ]
@stylistic/multiline-ternary [JS, TS, React JS, React TS, React TS + Vite] [ 'always-multiline' ]
@stylistic/new-parens [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
@stylistic/no-extra-parens [JS, TS, React JS, React TS, React TS + Vite] [ 'functions' ]
@stylistic/no-mixed-operators [JS, TS, React JS, React TS, React TS + Vite] [ { groups: [ [ '==', '!=', '===', '!==', '>', '>=', '<', '<=' ], [ '&&', '||' ], [ 'in', 'instanceof' ] ], allowSamePrecedence: true } ]
@stylistic/no-multi-spaces [JS, TS, React JS, React TS, React TS + Vite] [ { ignoreEOLComments: false, includeTabs: true } ]
@stylistic/no-multiple-empty-lines [JS, TS, React JS, React TS, React TS + Vite] [ { max: 1, maxBOF: 0, maxEOF: 0 } ]
@stylistic/no-tabs [JS, TS, React JS, React TS, React TS + Vite] [ { allowIndentationTabs: false } ]
@stylistic/no-trailing-spaces [JS, TS, React JS, React TS, React TS + Vite] [ { skipBlankLines: false, ignoreComments: false } ]
@stylistic/operator-linebreak [JS, TS, React JS, React TS, React TS + Vite] [ 'before' ]
@stylistic/padded-blocks [JS, TS, React JS, React TS, React TS + Vite] [ { blocks: 'never', classes: 'never', switches: 'never' }, { allowSingleLineBlocks: false } ]
@stylistic/quote-props [JS, TS, React JS, React TS, React TS + Vite] [ 'consistent-as-needed' ]
@stylistic/quotes [JS, TS, React JS, React TS, React TS + Vite] [ 'single', { allowTemplateLiterals: 'never', avoidEscape: true, ignoreStringLiterals: false } ]
@stylistic/rest-spread-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'never' ]
@stylistic/semi [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
@stylistic/semi-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { before: false, after: true } ]
@stylistic/space-before-blocks [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
@stylistic/space-before-function-paren [JS, TS, React JS, React TS, React TS + Vite] [ { anonymous: 'always', asyncArrow: 'always', named: 'never' } ]
@stylistic/space-in-parens [JS, TS, React JS, React TS, React TS + Vite] [ 'never' ]
@stylistic/space-infix-ops [JS, TS, React JS, React TS, React TS + Vite] [ { int32Hint: false, ignoreOperators: [], ignoreTypes: false } ]
@stylistic/space-unary-ops [JS, TS, React JS, React TS, React TS + Vite] [ { words: true, nonwords: false } ]
@stylistic/spaced-comment [JS, TS, React JS, React TS, React TS + Vite] [ 'always', { block: { balanced: true, exceptions: [ '*' ], markers: [ '!' ] }, line: { exceptions: [ '/', '#' ], markers: [ '/' ] } } ]
@stylistic/template-curly-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'never' ]
@stylistic/template-tag-spacing [JS, TS, React JS, React TS, React TS + Vite] [ 'never' ]
@stylistic/type-annotation-spacing [JS, TS, React JS, React TS, React TS + Vite] [ {} ]
@stylistic/type-generic-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { before: false, after: false } ]
@stylistic/wrap-iife [JS, TS, React JS, React TS, React TS + Vite] [ 'any', { functionPrototypeMethods: true } ]
@stylistic/yield-star-spacing [JS, TS, React JS, React TS, React TS + Vite] [ { after: true, before: false } ]
@typescript-eslint/consistent-type-assertions [TS, React TS, React TS + Vite] [ { assertionStyle: 'never' } ]
@typescript-eslint/no-floating-promises [TS, React TS, React TS + Vite] [ { ignoreVoid: false } ]
@typescript-eslint/no-unused-expressions [TS, React TS, React TS + Vite] [ { allowShortCircuit: false, allowTaggedTemplates: false, allowTernary: false } ]
@typescript-eslint/no-unused-vars [TS, React TS, React TS + Vite] [ { args: 'after-used', argsIgnorePattern: '^_', caughtErrors: 'all', caughtErrorsIgnorePattern: '^_' } ]
array-callback-return [JS, TS, React JS, React TS, React TS + Vite] [ { allowImplicit: false, checkForEach: false, allowVoid: false } ]
complexity [JS, TS, React JS, React TS, React TS + Vite] [ { max: 15, variant: 'classic' } ]
curly [JS, TS, React JS, React TS, React TS + Vite] [ 'all' ]
eqeqeq [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
getter-return [JS, React JS] [ { allowImplicit: false } ]
no-cond-assign [JS, TS, React JS, React TS, React TS + Vite] [ 'always' ]
no-constant-binary-expression [JS, TS, React JS, React TS, React TS + Vite] [ { checkRelationalComparisons: false } ]
no-constant-condition [JS, TS, React JS, React TS, React TS + Vite] [ { checkLoops: 'allExceptWhileTrue' } ]
no-empty [JS, TS, React JS, React TS, React TS + Vite] [ { allowEmptyCatch: false } ]
no-empty-pattern [JS, TS, React JS, React TS, React TS + Vite] [ { allowObjectPatternsAsParameters: false } ]
no-eval [JS, TS, React JS, React TS, React TS + Vite] [ { allowIndirect: false } ]
no-extend-native [JS, TS, React JS, React TS, React TS + Vite] [ { exceptions: [] } ]
no-extra-boolean-cast [JS, TS, React JS, React TS, React TS + Vite] [ {} ]
no-fallthrough [JS, TS, React JS, React TS, React TS + Vite] [ { allowEmptyCase: false, reportUnusedFallthroughComment: false } ]
no-global-assign [JS, TS, React JS, React TS, React TS + Vite] [ { exceptions: [] } ]
no-invalid-regexp [JS, TS, React JS, React TS, React TS + Vite] [ {} ]
no-irregular-whitespace [JS, TS, React JS, React TS, React TS + Vite] [ { skipComments: false, skipJSXText: false, skipRegExps: false, skipStrings: true, skipTemplates: false } ]
no-misleading-character-class [JS, TS, React JS, React TS, React TS + Vite] [ { allowEscape: false } ]
no-promise-executor-return [JS, TS, React JS, React TS, React TS + Vite] [ { allowVoid: false } ]
no-redeclare [JS, React JS] [ { builtinGlobals: true } ]
no-self-assign [JS, TS, React JS, React TS, React TS + Vite] [ { props: true } ]
no-shadow-restricted-names [JS, TS, React JS, React TS, React TS + Vite] [ { reportGlobalThis: true } ]
no-undef [JS, React JS] [ { typeof: false } ]
no-unsafe-negation [JS, React JS] [ { enforceForOrderingRelations: false } ]
no-unsafe-optional-chaining [JS, TS, React JS, React TS, React TS + Vite] [ { disallowArithmeticOperators: false } ]
no-unused-expressions [JS, React JS] [ { allowShortCircuit: false, allowTernary: false, allowTaggedTemplates: false, enforceForJSX: false, ignoreDirectives: false } ]
no-unused-vars [JS, React JS] [ { vars: 'all', args: 'after-used', ignoreRestSiblings: false, caughtErrors: 'all', ignoreClassWithStaticInitBlock: false, ignoreUsingDeclarations: false, reportUsedIgnorePattern: false, argsIgnorePattern: '^_', caughtErrorsIgnorePattern: '^_' } ]
no-useless-escape [JS, TS, React JS, React TS, React TS + Vite] [ { allowRegexCharacters: [] } ]
prefer-const [JS, TS, React JS, React TS, React TS + Vite] [ { destructuring: 'any', ignoreReadBeforeAssign: false } ]
prefer-promise-reject-errors [JS, React JS] [ { allowEmptyReject: false } ]
preserve-caught-error [JS, TS, React JS, React TS, React TS + Vite] [ { requireCatchParameter: false, errorClassNames: [] } ]
react-refresh/only-export-components [React TS + Vite] [ { allowConstantExport: true, allowCompoundComponents: true } ]
use-isnan [JS, TS, React JS, React TS, React TS + Vite] [ { enforceForIndexOf: false, enforceForSwitchCase: true } ]
valid-typeof [JS, TS, React JS, React TS, React TS + Vite] [ { requireStringLiterals: false } ]
```
