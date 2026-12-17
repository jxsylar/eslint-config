import { ESLint } from 'eslint';
import { readFile, writeFile } from 'node:fs/promises';
import { inspect } from 'node:util';
import { defineConfig } from '../dist/index.js';

const scenarios = [
  { label: 'JS', name: 'JavaScript', file: 'src/example.js', options: {} },
  { label: 'TS', name: 'TypeScript', file: 'src/example.ts', options: {} },
  { label: 'React JS', name: 'React + JavaScript', file: 'src/example.jsx', options: { react: true } },
  { label: 'React TS', name: 'React + TypeScript', file: 'src/example.tsx', options: { react: true } },
  { label: 'React TS + Vite', name: 'React + TypeScript + Vite', file: 'src/example.tsx', options: { react: { vite: true } } },
];

const views = await Promise.all(scenarios.map(async ({ options, file }) => {
  const eslint = new ESLint({ overrideConfigFile: true, overrideConfig: defineConfig(options) });
  const config = await eslint.calculateConfigForFile(file);
  return config.rules;
}));
const labels = scenarios.map(({ label }) => label);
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
  '本清单由五种配置自动生成。使用自定义覆盖项时，请用 `eslint --print-config <文件路径>` 查看目标文件的最终配置。',
  '',
  '各场景启用规则数量：' + counts.join(' / ') + '（按表格列顺序）。',
  '',
  '团队额外规范见 README.md。关闭的重复 React Hooks 规则显示为 off。',
  '',
  '| 规则 | ' + labels.join(' | ') + ' |',
  '| --- |' + ' --- |'.repeat(labels.length),
];
// 将相同参数的场景合并为一行，便于审阅级别不变的参数调整。
function optionRows(key) {
  const groups = new Map();
  for (const [index, rules] of views.entries()) {
    const rule = rules[key];
    if (!rule || rule[0] === 0 || rule.length === 1) {
      continue;
    }
    // JSON.stringify 会把 Infinity 写成 null，导致消费者无法复用这些参数。
    const options = inspect(rule.slice(1), {
      compact: true,
      breakLength: Infinity,
      depth: null,
      maxArrayLength: null,
      maxStringLength: null,
    });
    groups.set(options, [...(groups.get(options) ?? []), labels[index]]);
  }
  return [...groups].map(([options, names]) => `${key} [${names.join(', ')}] ${options}`);
}

const content = [
  ...heading,
  ...rows,
  '',
  '## 规则参数',
  '',
  '以下仅列出启用且带参数的规则。方括号中的场景使用相同参数，级别见上表。参数使用 JavaScript 数组表示，`Infinity` 表示没有上限。',
  '',
  '```text',
  ...keys.flatMap(optionRows),
  '```',
  '',
].join('\n');
if (process.argv.includes('--check')) {
  if (await readFile('RULES.md', 'utf8') !== content) {
    throw new Error('规则级别或参数发生变化，请按 docs/release.md 更新并审阅 RULES.md。');
  }
  const readme = (await readFile('README.md', 'utf8')).split(/\r?\n/);
  for (const [index, { name }] of scenarios.entries()) {
    const row = `| ${name} | ${counts[index]} |`;
    if (!readme.includes(row)) {
      throw new Error('请同步 README.md 中的规则数量 ' + row);
    }
  }
} else {
  await writeFile('RULES.md', content);
}
console.log('Rule counts:', counts);
