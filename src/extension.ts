import * as vscode from 'vscode';
import { getSelectedText } from './utils';
import { TransifySider } from './views/sidebar/ReactViewLoader';
import { CredentialsManager } from './drive/credentials/credentialsManager';
import { CredentialsConfigurator } from './credentialsConfigurator';
import { DriveAuthenticator } from './auth/driveAuthenticator';
import { GoogleDriveFileProvider } from './drive/model/googleDriveFileProvider';

export const CONFIGURE_CREDENTIALS_COMMAND = 'transify.google.configureCredentials';

export function activate(context: vscode.ExtensionContext) {
  const provider = new TransifySider(context.extensionUri);

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(TransifySider.viewType, provider, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand('transify.route2AddTransifyKeysView', () => {
      const selectedText = getSelectedText();
      provider.showAddTransifyView(selectedText);
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand('transify.getTransifyKeys', () => {
      vscode.window.showInformationMessage('transify.getTransifyKeys');
      provider.initTransify();
    })
  );

  const credentialsManager = new CredentialsManager();
  const driveAuthenticator = new DriveAuthenticator(credentialsManager);
  const credentialsConfigurator = new CredentialsConfigurator(driveAuthenticator);
  const googleFileProvider = new GoogleDriveFileProvider(driveAuthenticator);

  context.subscriptions.push(
    vscode.commands.registerCommand(CONFIGURE_CREDENTIALS_COMMAND, () => {
      credentialsConfigurator.configureCredentials();
    })
  );

  credentialsConfigurator.checkCredentialsConfigured();

  context.subscriptions.push(
    vscode.commands.registerCommand('transify.google.drive.files', () => {
      vscode.window.showInformationMessage('Start transify.google.drive.files');
      googleFileProvider.provideFiles('root').then(res => {
        console.log('drive files:', res);
      });
    })
  );
}

// this method is called when your extension is deactivated
export function deactivate() {}
