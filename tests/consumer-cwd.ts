import { ESLint } from 'eslint';
import { defineConfig } from 'eslint/config';
import moderate from '../src/index.ts';

// 必须先导入预设再切换目录，才能发现预设在导入时固定了解析根目录的问题。
process.chdir(process.argv[2]);

const eslint = new ESLint({
  overrideConfigFile: true,
  overrideConfig: defineConfig(moderate, {
    files: ['probe.ts'],
    languageOptions: { parserOptions: { projectService: { allowDefaultProject: ['probe.ts'] } } },
  }),
});
const [result] = await eslint.lintText('void Promise.resolve();\n', { filePath: 'probe.ts' });
console.log(JSON.stringify(result.messages));
