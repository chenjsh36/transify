// 单独处理 webview 的 transify map，避免直接使用 transifyProvider 的 TransifyMap 而导致编译报错
export interface WebviewTransifyMap {
  resource: Record<string, Record<string, string>>;
  collection: Record<string, Record<string, string>>;
}

export interface WebviewTranslatorConfig {
  resources?: string[];
  lazyResources?: string[];
  collections?: string[];
  lazyCollections?: string[];
  utmCollections?: string[];
  utmLazyCollections?: string[];
}

export type WebviewTranslatorConfigMap = Record<string, WebviewTranslatorConfig>;
