import * as vscode from 'vscode';

export function showMessage(text: string) {
  vscode.window.showInformationMessage(text);
}
