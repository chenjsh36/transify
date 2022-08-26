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
  const path = projectPath ? `${firstWorkspacePath}/${projectPath}` : firstWorkspacePath;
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
      branchName: currentBrand,
    };
  } catch (e: any) {
    const message = e?.errorMessage || `Get current git branch failed. ${path}`;
    vscode.window.showErrorMessage(message);
    return {
      jiraId: '',
      branchName: '',
    };
  }
}
