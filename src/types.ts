/** React 规则选项。 */
export interface ReactOptions {
  /** 使用 Vite 时启用 Fast Refresh 检查，默认关闭。 */
  vite?: boolean;
}

/** 消费者配置选项。示例见本包根目录 llms.txt 指向的 README.md「配置接口」。 */
export interface ConfigOptions {
  /** 默认关闭。React 项目传 true，React + Vite 项目可传 { vite: true }。 */
  react?: boolean | ReactOptions;
  /** TS 项目解析根目录，默认 process.cwd()。支持绝对路径和相对当前工作目录的路径。 */
  rootDir?: string;
  /** 追加全局忽略模式，保留默认忽略项。 */
  ignores?: string[];
  /** 全局变量环境，默认 mixed，按文件路径区分浏览器和 Node.js。 */
  environment?: 'browser' | 'node' | 'mixed';
}
