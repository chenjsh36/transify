import * as vscode from 'vscode';
import * as path from 'path';
const exec = require('child_process').exec;

interface CmdFuncType {
  (args?: string | string[]): string;
}
type CmdTypes = string | CmdFuncType;

export function execCommand(
  cmd: CmdFuncType,
  options: any
): (params?: string | string[]) => Promise<string>;
export function execCommand(
  cmd: string,
  options: any
): (params?: string | string[]) => Promise<string>;
export function execCommand(
  cmd: CmdTypes,
  options: any = {}
): (params: string | string[]) => Promise<string> {
  return (params?: string | string[]) =>
    new Promise((resolve, reject) => {
      let cmdString = null;
      if (typeof cmd === 'string') {
        if (params) {
          if (typeof params === 'string') {
            cmdString = cmd + ' ' + params;
          } else {
            cmdString = cmd + ' ' + params.join(' ');
          }
        } else {
          cmdString = cmd;
        }
      } else {
        cmdString = cmd(params);
      }
      exec(cmdString, options, function (error: Error, stdout: string, stderr: string) {
        if (error) {
          reject(new Error(stderr || error.message));
        } else {
          resolve(stdout);
        }
      });
    });
}

function buildGitPathCandidates(workspacePath: string, projectPath?: string): string[] {
  const normalizedWorkspacePath = path.normalize(workspacePath);
  const basePaths = new Set<string>([normalizedWorkspacePath]);

  if (projectPath) {
    const normalizedProjectPath = path.normalize(projectPath);
    const resolvedProjectPath = path.isAbsolute(normalizedProjectPath)
      ? normalizedProjectPath
      : path.resolve(normalizedWorkspacePath, normalizedProjectPath);
    basePaths.add(resolvedProjectPath);
  }

  const candidates = new Set<string>();

  basePaths.forEach(basePath => {
    let currentPath = basePath;
    while (currentPath) {
      candidates.add(currentPath);
      if (currentPath === normalizedWorkspacePath) {
        break;
      }
      const parentPath = path.dirname(currentPath);
      if (parentPath === currentPath) {
        break;
      }
      currentPath = parentPath;
    }
  });

  return Array.from(candidates);
}

export async function getJiraIdFromCurrentBranch(projectPath?: string): Promise<{
  jiraId: string;
  branchName: string;
}> {
  const workspaceFolders = vscode.workspace.workspaceFolders;
  if (!workspaceFolders || !workspaceFolders.length) {
    vscode.window.showErrorMessage('No workspace has been opened');
    return {
      jiraId: '',
      branchName: '',
    };
  }
  const firstWorkspaceFolder = workspaceFolders?.[0];
  const firstWorkspacePath = firstWorkspaceFolder?.uri?.path;

  // 绝对路径直接使用；相对路径基于 workspace 解析。
  // 同时从目标目录逐级回退到 workspace 根，兼容子项目 / 嵌套 git 仓库。
  const pathsToTry = buildGitPathCandidates(firstWorkspacePath, projectPath);

  let lastError: any = null;

  // 依次尝试每个路径
  for (const currentPath of pathsToTry) {
    try {
      const currentBrand = await execCommand('git branch --show-current', { cwd: currentPath })();
      const branchName = currentBrand.trim();
      const jiraIdReg = /([A-Z]+-[0-9]+)/i;
      const regExecResult = jiraIdReg.exec(branchName);
      let jiraId = '';
      if (regExecResult && regExecResult.length) {
        jiraId = regExecResult[1];
      }
      return {
        jiraId,
        branchName,
      };
    } catch (e: any) {
      // 记录错误，继续尝试下一个路径
      lastError = e;
      continue;
    }
  }

  // 所有路径都失败了，报错
  const message = lastError?.message || `Get current git branch failed. Tried paths: ${pathsToTry.join(', ')}`;
  vscode.window.showErrorMessage(message);
  return {
    jiraId: '',
    branchName: '',
  };
}
