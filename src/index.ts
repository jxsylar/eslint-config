import { defineConfig as flatConfig } from 'eslint/config';
import { base } from './configs/base.js';
import { reactConfig } from './configs/react.js';
import type { ConfigOptions } from './types.js';

export type { ConfigOptions, ReactOptions } from './types.js';

/** Create the fixed, moderate shared policy with optional React support. */
export function defineConfig(options: ConfigOptions = {}) {
  return flatConfig([
    ...base(options),
    ...(options.react ? reactConfig(options.react === true ? {} : options.react) : []),
  ]);
}
