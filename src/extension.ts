import * as vscode from 'vscode';
import { getSelectedText } from './utils';
import { TransifySider } from './views/sidebar/ReactViewLoader';
import { CredentialsManager } from './drive/credentials/credentialsManager';
import { CredentialsConfigurator } from './credentialsConfigurator';
import { DriveAuthenticator } from './auth/driveAuthenticator';
import { GoogleDriveFileProvider } from './drive/model/googleDriveFileProvider';
import { GoogleSheetProvider } from './drive/model/googleSheetProvider';
import * as Commands from './constants/commands';
import { TransifyProvider } from './transify/transifyProvider';
import { execCommand, getJiraIdFromCurrentBranch } from './utils/command';
import { TsHoverProvider } from './providers/HoverProvider';
import { TranslationStatusProvider } from './transify/translationStatusProvider';
import { TranslationStatusPanel } from './views/editor/TranslationStatusPanel';
import { DriveExtensionSettings } from './driveExtensionSettings';

export function activate(context: vscode.ExtensionContext) {
  const driveExtensionSettings = new DriveExtensionSettings();
  const credentialsManager = new CredentialsManager(context);
  const driveAuthenticator = new DriveAuthenticator(credentialsManager);
  const credentialsConfigurator = new CredentialsConfigurator(driveAuthenticator);
  const googleFileProvider = new GoogleDriveFileProvider(driveAuthenticator);
  const googleSheetProvider = new GoogleSheetProvider(driveAuthenticator);

  const transifyProvider = new TransifyProvider();
  const siderBarProvider = new TransifySider(
    context.extensionUri,
    transifyProvider,
    googleSheetProvider,
    credentialsConfigurator
  );
  const tsHoverProvider = new TsHoverProvider(transifyProvider);
  const translationStatusProvider = new TranslationStatusProvider(
    transifyProvider,
    googleSheetProvider,
    driveExtensionSettings
  );

  context.subscriptions.push(
    vscode.window.registerWebviewViewProvider(TransifySider.viewType, siderBarProvider, {
      webviewOptions: { retainContextWhenHidden: true },
    })
  );
  context.subscriptions.push(
    vscode.languages.registerHoverProvider("*", tsHoverProvider)
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(Commands.SHOW_ADD_PANNEL, () => {
      const selectedText = getSelectedText();
      siderBarProvider.showAddTransifyView(selectedText);
    })
  );
  context.subscriptions.push(
    vscode.commands.registerCommand(Commands.GET_TRANSIFY_KEYS, () => {
      vscode.window.showInformationMessage('transify.getTransifyKeys');
      siderBarProvider.transifyProvider.initTransify();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(Commands.CONFIGURE_CREDENTIALS_COMMAND, () => {
      credentialsConfigurator.configureCredentials();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(Commands.OPEN_TRANSLATION_STATUS, async () => {
      await transifyProvider.initTransify();
      TranslationStatusPanel.show(context, translationStatusProvider);
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand(Commands.CLEAR_CREDENTIALS_TOKEN, () => {
      credentialsConfigurator.clearCredentialsAndToken();
    })
  );

  context.subscriptions.push(
    vscode.commands.registerCommand('transify.google.drive.files', () => {
      vscode.window.showInformationMessage('Start transify.google.drive.files');

      // googleFileProvider.provideFiles('root').then(res => {
      //   console.log('drive files:', res);
      // });
      // googleSheetProvider
      //   .getValues('1auZL9tfioh4co0EfQXPbNxqKxyi0Fu24qipQil7p-8k', 'SPML-1')
      //   .then(res => {
      //     console.log('sheets:', res);
      //   });
      // googleSheetProvider.createSpreadsheet('new transify - SPML-1025');
      // googleSheetProvider.update(
      //   '1auZL9tfioh4co0EfQXPbNxqKxyi0Fu24qipQil7p-8k',
      //   'SPML-1!A1:B1',
      //   {},
      //   {
      //     values: [[1, 2, 3, 4]],
      //   }
      // );
      // getJiraIdFromCurrentBranch().then(jiraId => {
      //   vscode.window.showInformationMessage(`current jira id: ${jiraId}`);
      // });

      // debugger;
      // const path = vscode.workspace.workspaceFolders;
      // console.log('path:', path);
      // const workspacePath = path?.[0]?.uri;
      // if (workspacePath?.path) {
      // }
    })
  );

  // Load translations for hover and commands without creating or updating workspace cache files.
  void transifyProvider.initTransifyForStartup();

  // Removed automatic credentials check on startup
  // Credentials will be checked when user enables Google Sheet sync
}

// this method is called when your extension is deactivated
export function deactivate() {}
