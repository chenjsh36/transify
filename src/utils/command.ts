import * as vscode from 'vscode';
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
          reject(stderr);
        } else {
          resolve(stdout);
        }
      });
    });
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
  
  // 定义要尝试的路径列表（按优先级排序）
  const pathsToTry: string[] = [];
  if (projectPath) {
    // 如果有 projectPath，先尝试组合路径
    pathsToTry.push(`${firstWorkspacePath}/${projectPath}`);
  }
  // 然后尝试工作区根路径作为兜底
  pathsToTry.push(firstWorkspacePath);
  
  let lastError: any = null;
  
  // 依次尝试每个路径
  for (const path of pathsToTry) {
    try {
      const currentBrand = await execCommand('git branch --show-current', { cwd: path })();
      const jiraIdReg = /([A-Z]+-[0-9]+)\//gi;
      const regExecResult = jiraIdReg.exec(currentBrand);
      let jiraId = '';
      if (regExecResult && regExecResult.length) {
        jiraId = regExecResult[1];
      }
      return {
        jiraId,
        branchName: currentBrand.trim(),
      };
    } catch (e: any) {
      // 记录错误，继续尝试下一个路径
      lastError = e;
      continue;
    }
  }
  
  // 所有路径都失败了，报错
  const message = lastError?.errorMessage || `Get current git branch failed. Tried paths: ${pathsToTry.join(', ')}`;
  vscode.window.showErrorMessage(message);
  return {
    jiraId: '',
    branchName: '',
  };
}
