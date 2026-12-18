import type { Linter } from 'eslint';
import { base, typeChecked } from './configs/base.ts';
import { reactBase, reactTypeChecked, vite } from './configs/react.ts';

// 每个配置块独立拥有可变数据。插件与解析器包含函数，且 ESLint 按对象身份判断插件是否重复注册。
function isolateConfig({ plugins, languageOptions, ...data }: Linter.Config): Linter.Config {
  const config: Linter.Config = structuredClone(data);
  if (plugins) {
    config.plugins = { ...plugins };
  }
  if (languageOptions) {
    const { parser, ...options } = languageOptions;
    config.languageOptions = structuredClone(options);
    if (parser) {
      config.languageOptions.parser = parser;
    }
  }
  return config;
}

/**
 * 原生 Flat Config 预设，使用 eslint/config 的 defineConfig 组合。
 * @see 本包根目录的 llms.txt 和 README.md 中的「配置接口」。
 */
export const configs = {
  get base(): Linter.Config[] {
    return base.map(isolateConfig);
  },
  get typeChecked(): Linter.Config[] {
    return typeChecked.map(isolateConfig);
  },
  get moderate(): Linter.Config[] {
    return [...base, ...typeChecked].map(isolateConfig);
  },
  get reactBase(): Linter.Config[] {
    return reactBase.map(isolateConfig);
  },
  get reactTypeChecked(): Linter.Config[] {
    return reactTypeChecked.map(isolateConfig);
  },
  get react(): Linter.Config[] {
    return [...reactBase, ...reactTypeChecked].map(isolateConfig);
  },
  get vite(): Linter.Config[] {
    return vite.map(isolateConfig);
  },
};

const moderate: Linter.Config[] = configs.moderate;
export default moderate;
