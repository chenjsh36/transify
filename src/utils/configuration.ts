import * as vscode from 'vscode';

type ConfigurationKey = 'token' | 'keyPrefix';

export const getKeyPrefixFromSetting = (): string => {
  const config = vscode.workspace.getConfiguration('transify').get('keyPrefix') as string;
  return config;
};

/**
 * 获取 resource 到 project 的映射配置
 */
export const getResourceProjectMap = (): Record<string, string> => {
  const config = vscode.workspace.getConfiguration('transify').get('resourceProjectMap') as Record<string, string> | undefined;
  return config || {};
};

/**
 * 根据 resourceId 获取对应的 project
 * @param resourceId 资源 ID
 * @returns project 名称，如果未配置则返回空字符串
 */
export const getProjectByResourceId = (resourceId: string): string => {
  const map = getResourceProjectMap();
  return map[resourceId] || '';
};

/**
 * 生成 Transify resource URL
 * @param resourceId 资源 ID
 * @returns 完整的 resource URL
 */
export const getTransifyResourceUrl = (resourceId: string): string => {
  const project = getProjectByResourceId(resourceId);
  if (project) {
    return `https://transify.sea.com/projects/${project}/resources/${resourceId}`;
  }
  // 如果没有配置 project，使用旧格式作为兜底
  return `https://transify.sea.com/resources/${resourceId}`;
};
