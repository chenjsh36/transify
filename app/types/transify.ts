// 单独处理 webview 的 transify map，避免直接使用 transifyProvider 的 TransifyMap 而导致编译报错
export interface WebviewTransifyMap {
  resource: Record<string, Record<string, string>>;
  /**
   * Legacy TSP collections translations.
   */
  collection: Record<string, Record<string, string>>;
  /**
   * UTM collections translations.
   */
  utmCollection: Record<string, Record<string, string>>;
}

// The webview only uses this for project selection display.
export type WebviewTranslatorConfigMap = Record<string, unknown>;

