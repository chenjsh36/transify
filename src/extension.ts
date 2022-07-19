import * as vscode from "vscode";
import { getSelectedText } from "./utilities";
import { HelloWorldPanel } from "./panels/HelloWorldPanel";
import { TransifySider } from "./sidebar/TransifySidebar";

export function activate(context: vscode.ExtensionContext) {
  console.log("activate");

	// 注册 activaty bar 的 views
  const provider = new TransifySider(context.extensionUri);
  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(
      TransifySider.viewType,
      provider,
      { webviewOptions: { retainContextWhenHidden: true }}
    )
  );

	// 注册 transify.route2AddTransifyKeysView 命令
  context.subscriptions.push(
		vscode.commands.registerCommand(
			"transify.route2AddTransifyKeysView",
			() => {
				vscode.window.showInformationMessage("transify.route2AddTransifyKeysView");
	
				const selectedText = getSelectedText();
				provider.showAddTransifyKeyView(selectedText);
				// HelloWorldPanel.render(context.extensionUri, selectedText);
			})
	);

	// 注册 transify.getTransifyKeys 命令
  context.subscriptions.push(
		vscode.commands.registerCommand(
			"transify.getTransifyKeys",
			() => {
				vscode.window.showInformationMessage("transify.getTransifyKeys");
				const selectedText = getSelectedText();
				provider.getTransifyKeys(selectedText);
			}
		)
	);
}

// this method is called when your extension is deactivated
export function deactivate() {}
