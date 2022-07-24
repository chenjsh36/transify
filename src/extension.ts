import * as vscode from 'vscode';
import { getSelectedText } from './utils';
import { TransifySider } from './views/sidebar/ReactViewLoader';
const fs = require('fs');

export function activate(context: vscode.ExtensionContext) {
  console.log('fs', vscode.workspace.workspaceFolders, vscode.workspace.workspaceFile);
  vscode.workspace.findFiles('module.json', '/node_modules/', 1).then((values: vscode.Uri[]) => {
    if (values.length) {
      fs.readFile(values[0].path, 'utf-8', (err: any, data: string) => {
        if (err) {
          console.error(err);
          return;
        }
        let moduleJson = {
          translator: {
            resources: [],
            collections: [],
            lazyResources: [],
            lazyCollections: [],
          },
        };
        try {
          moduleJson = JSON.parse(data);
        } catch (e) {
          console.error(e);
        }
        console.log('module.json\n', moduleJson.translator);
      });
    }
  });
  // fs.readdir(process.cwd(), (_err: any, files: any) => {
  //   files.forEach((file: any) => {
  //     console.log(file);
  //   });
  // });
  // 注册 activaty bar 的 views
  const provider = new TransifySider(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(TransifySider.viewType, provider, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );

  // 注册 transify.route2AddTransifyKeysView 命令
  context.subscriptions.push(
    vscode.commands.registerCommand('transify.route2AddTransifyKeysView', () => {
      vscode.window.showInformationMessage('transify.route2AddTransifyKeysView');

      const selectedText = getSelectedText();
      provider.showAddTransifyView(selectedText);
      // HelloWorldPanel.render(context.extensionUri, selectedText);
    })
  );

  // 注册 transify.getTransifyKeys 命令
  context.subscriptions.push(
    vscode.commands.registerCommand('transify.getTransifyKeys', () => {
      vscode.window.showInformationMessage('transify.getTransifyKeys');
      const selectedText = getSelectedText();
      provider.getTransifyKeys();
    })
  );
}

// this method is called when your extension is deactivated
export function deactivate() {}
