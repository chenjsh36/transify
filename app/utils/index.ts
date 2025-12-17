/**
 * 从 jiraId (如 "SPML-1234") 中提取数字部分作为 sheetId
 * @param sheetTitle jiraId 或 sheetTitle，如 "SPML-1234"
 * @returns 数字 ID，如 1234，如果无法提取则返回当前时间戳
 */
function getIdFromSheetTitle(sheetTitle?: string): number {
  if (!sheetTitle) {
    return Date.now();
  }
  const id = +sheetTitle.split('-')?.[1];
  if (isNaN(id)) {
    return Date.now();
  }
  return id;
}

/**
 * 生成 Google Sheet 链接
 * @param spreadsheetId Google Spreadsheet ID
 * @param sheetTitle jiraId 或 sheetTitle (如 "SPML-1234")，用于获取真实的 sheetId
 * @returns 完整的 Google Sheet 链接，包含 gid 参数
 */
export function getSheetLink({
  spreadsheetId,
  sheetTitle,
}: {
  spreadsheetId: string;
  sheetTitle?: string;
}) {
  if (!spreadsheetId) {
    return '';
  }
  
  // 从 sheetTitle (jiraId) 中提取数字作为真实的 sheetId
  const sheetId = getIdFromSheetTitle(sheetTitle);
  const hash = sheetTitle ? `?gid=${sheetId}#gid=${sheetId}` : '';
  return `https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit${hash}`;
}

/**
 * 生成 Transify resource URL
 * @param resourceId 资源 ID
 * @param resourceProjectMap resource 到 project 的映射
 * @returns 完整的 resource URL
 */
export function getTransifyResourceUrl(
  resourceId: string,
  resourceProjectMap?: Record<string, string>
): string {
  const project = resourceProjectMap?.[resourceId];
  if (project) {
    return `https://transify.sea.com/projects/${project}/resources/${resourceId}`;
  }
  // 如果没有配置 project，使用旧格式作为兜底
  return `https://transify.sea.com/resources/${resourceId}`;
}