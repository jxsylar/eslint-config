import { ESLint } from 'eslint';
import { writeFile } from 'node:fs/promises';
import { defineConfig } from '../dist/index.js';

async function effective(options, file) {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: defineConfig(options) });
  const config = await eslint.calculateConfigForFile(file);
  return config.rules;
}

const views = await Promise.all([
  effective({}, 'src/example.js'),
  effective({}, 'src/example.ts'),
  effective({ react: true }, 'src/example.jsx'),
  effective({ react: true }, 'src/example.tsx'),
  effective({ react: { vite: true } }, 'src/example.tsx'),
]);
const keys = [...new Set(views.flatMap((rules) => Object.keys(rules)))].sort();
const levels = ['off', 'warn', 'error'];
const rows = keys.filter((key) => views.some((rules) => rules[key]?.[0] > 0)).map((key) => {
  const cells = views.map((rules) => levels[rules[key]?.[0]] ?? '—');
  return '| `' + key + '` | ' + cells.join(' | ') + ' |';
});
const counts = views.map((rules) => Object.values(rules).filter((rule) => rule[0] > 0).length);
const heading = [
  '# 实际生效规则清单',
  '',
  '调整消费项目的规则前，请先读 [配置导航](./llms.txt) 和 [追加规则与局部覆盖](./README.md#追加规则与局部覆盖)。',
  '',
  '本包维护者在源码仓库运行 `pnpm build && pnpm rules` 更新此清单。',
  '',
  '各场景启用规则数量：' + counts.join(' / ') + '（按表格列顺序）。',
  '',
  '团队额外规范见 README.md。关闭的重复 React Hooks 规则显示为 off。',
  '',
  '| 规则 | JS | TS | React JS | React TS | React TS + Vite |',
  '| --- | --- | --- | --- | --- | --- |',
];
await writeFile('RULES.md', [...heading, ...rows, ''].join('\n'));
console.log('Rule counts:', counts);
