/** Optional React support; Fast Refresh is specific to Vite. */
export interface ReactOptions {
  vite?: boolean;
}

/** Shared configuration for a consumer's project. */
export interface ConfigOptions {
  react?: boolean | ReactOptions;
  /** Absolute or cwd-relative path to the consumer project root. */
  rootDir?: string;
  /** Additional global ignore patterns. */
  ignores?: string[];
  /** Browser, Node, or directory-based globals (default). */
  environment?: 'browser' | 'node' | 'mixed';
}
