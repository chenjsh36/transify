import * as vscode from 'vscode';
import { TranslationStatusProvider } from '../../transify/translationStatusProvider';
import { getReactWebviewHtml } from '../shared/getReactWebviewHtml';
import { DriveExtensionSettings } from '../../driveExtensionSettings';

export class TranslationStatusPanel {
  private static currentPanel?: TranslationStatusPanel;
  private readonly panel: vscode.WebviewPanel;
  private readonly disposables: vscode.Disposable[] = [];
  private isReady = false;
  private readonly settings = new DriveExtensionSettings();

  public static show(context: vscode.ExtensionContext, provider: TranslationStatusProvider) {
    if (TranslationStatusPanel.currentPanel) {
      TranslationStatusPanel.currentPanel.panel.reveal(vscode.ViewColumn.One);
      return;
    }

    const panel = vscode.window.createWebviewPanel(
      'transify.translationStatus',
      'Transify Translation Status',
      vscode.ViewColumn.One,
      {
        enableScripts: true,
        retainContextWhenHidden: true,
        localResourceRoots: [context.extensionUri],
      }
    );

    TranslationStatusPanel.currentPanel = new TranslationStatusPanel(panel, context, provider);
  }

  private constructor(
    panel: vscode.WebviewPanel,
    private readonly context: vscode.ExtensionContext,
    private readonly provider: TranslationStatusProvider
  ) {
    this.panel = panel;
    this.panel.webview.html = this.getHtml();
    this.registerEvents();
  }

  private registerEvents() {
    this.panel.onDidDispose(() => this.dispose(), null, this.disposables);
    this.panel.webview.onDidReceiveMessage(
      async message => {
        if (message?.type === 'ready') {
          this.isReady = true;
          await this.refresh({ forceRefresh: false });
          return;
        }

        if (message?.type === 'refresh') {
          await this.refresh({
            forceRefresh: Boolean(message.forceRefresh),
            sheetTitleOverride: message.sheetTitle,
            languageCodes: message.languageCodes,
          });
          return;
        }

        if (message?.type === 'saveDefaultLanguages') {
          await this.settings.updateTranslationStatusDefaultLanguageCodes(message.languageCodes ?? []);
          this.panel.webview.postMessage({
            type: 'defaultLanguagesSaved',
            languageCodes: message.languageCodes ?? [],
          });
          vscode.window.showInformationMessage('Saved default translation status languages to workspace settings.');
          return;
        }

        if (message?.type === 'openDefaultLanguagesSetting') {
          await vscode.commands.executeCommand(
            'workbench.action.openSettings',
            'transify.translationStatusDefaultLanguageCodes'
          );
        }
      },
      null,
      this.disposables
    );
  }

  private async refresh({
    forceRefresh,
    sheetTitleOverride,
    languageCodes,
  }: {
    forceRefresh: boolean;
    sheetTitleOverride?: string;
    languageCodes?: string[];
  }) {
    this.panel.webview.postMessage({
      type: 'loading',
      forceRefresh,
      message: forceRefresh ? 'Refreshing latest translations...' : 'Loading translation status...',
    });
    try {
      const payload = await this.provider.buildTranslationStatus({
        forceRefresh,
        sheetTitleOverride,
        languageCodes,
      });
      this.panel.webview.postMessage({ type: 'data', payload });
    } catch (error: any) {
      this.panel.webview.postMessage({
        type: 'error',
        message: error?.message || String(error),
      });
    }
  }

  private dispose() {
    TranslationStatusPanel.currentPanel = undefined;
    this.isReady = false;
    while (this.disposables.length) {
      const disposable = this.disposables.pop();
      disposable?.dispose();
    }
  }

  private getHtml() {
    return getReactWebviewHtml({
      webview: this.panel.webview,
      extensionUri: this.context.extensionUri,
      scriptPath: ['out', 'app', 'translation-status.js'],
      title: 'Transify Translation Status',
    });
  }
}
