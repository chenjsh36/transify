import * as vscode from 'vscode';
export * from './getUri';
export * from './info';

export function getSelectedText() {
  const vswindow = vscode.window;
  const editor = vswindow.activeTextEditor;
  if (!editor) {
    vswindow.showInformationMessage('Open a file first to manipulate text selections');
    return '';
  }
  const selections = editor.selections;
  const range = new vscode.Range(selections[0].start, selections[selections.length - 1].end);
  const text = editor.document.getText(range) || '';
  return text;
}
