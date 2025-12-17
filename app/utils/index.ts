export function getSheetLink({
  sheetId,
  gid,
}: {
  sheetId: string;
  gid?: string
}) {
  const hash = gid ? `#gid=${gid}` : '';
  return `https://docs.google.com/spreadsheets/d/${sheetId}/edit${hash}`;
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