import type { Linter } from 'eslint';
import { defineConfig as flatConfig } from 'eslint/config';
import { base } from './configs/base.js';
import { reactConfig } from './configs/react.js';
import type { ConfigOptions } from './types.js';

export type { ConfigOptions, ReactOptions } from './types.js';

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
 * 返回 ESLint Flat Config 数组。项目规则应追加在共享配置之后。
 * @see 本包根目录的 llms.txt 和 README.md 中的「消费者最佳实践」。
 */
export function defineConfig(options: ConfigOptions = {}): Linter.Config[] {
  return flatConfig([
    ...base(options),
    ...(options.react ? reactConfig(options.react === true ? {} : options.react) : []),
  ]).map(isolateConfig);
}
