import * as vscode from 'vscode';
import * as utils from '../../utils';
import * as MsgFromWebview from '../../constants/messageFromWebview';
import {
  AddTransifyDoneMessage,
  GetJiraIdDoneMessage,
  GetSettingConfigDoneMessage,
  GetTransifyDoneMessage,
  ShowTransifyViewMessage,
  UpdateTranslatorConfigDoneMessage,
} from '../../types/messageFromExt';
import {
  ReqAddTransifyMessage,
  ReqGetJiraIdMessage,
  ReqGetSettingConfigMessage,
  ReqGetTransifyMessage,
  ReqInitTransify,
  ReqUpdateTranslatorConfigMessage,
} from '../../types/messageFromWebview';
import { TransifyProvider } from '../../transify/transifyProvider';
import { GoogleSheetProvider } from '../../drive/model/googleSheetProvider';
import { DriveExtensionSettings } from '../../driveExtensionSettings';
import { getJiraIdFromCurrentBranch } from '../../utils/command';
import { CredentialsConfigurator } from '../../credentialsConfigurator';
import {
  ReqCheckGoogleCredentialsMessage,
  ReqConfigureGoogleCredentialsMessage,
} from '../../types/messageFromWebview';
import {
  CheckGoogleCredentialsDoneMessage,
  ConfigureGoogleCredentialsDoneMessage,
} from '../../types/messageFromExt';

// this method is called when your extension is activated
// your extension is activated the very first time the command is executed
export class TransifySider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'transifySideBar';

  private _extensionUri: vscode.Uri;
  private _view?: vscode.WebviewView;
  private driveExtensionSettings = new DriveExtensionSettings();

  constructor(
    private readonly extensionUri: vscode.Uri,
    public transifyProvider: TransifyProvider,
    public googleSheetProvider: GoogleSheetProvider,
    public credentialsConfigurator?: CredentialsConfigurator
  ) {
    this._extensionUri = extensionUri;
  }

  /**
   * 展示添加 Transify 的面板，并提供当前用户选择的文本作为 key
   */
  public async showAddTransifyView(selectedText: string = '') {
    let wasInitialized = false;
    
    // 如果 webview 还未初始化，先显示它来触发初始化
    if (!this._view) {
      // 尝试使用多个可能的命令格式来显示 view
      const possibleCommands = [
        `workbench.view.extension.${TransifySider.viewType}`,
        `workbench.action.view.extension.${TransifySider.viewType}`,
        `${TransifySider.viewType}.focus`,
      ];
      
      let commandExecuted = false;
      for (const command of possibleCommands) {
        try {
          await vscode.commands.executeCommand(command);
          commandExecuted = true;
          break;
        } catch (e) {
          // 继续尝试下一个命令
        }
      }
      
      if (!commandExecuted) {
        // 如果所有命令都失败，尝试直接显示 view（如果已注册）
        // 这会在用户下次打开 view 时触发 resolveWebviewView
        console.warn('Could not find command to show view, view will be initialized when user opens it manually');
      }
      
      // 等待 webview 初始化（最多等待 1.5 秒）
      let retries = 0;
      const maxRetries = 15;
      while (!this._view && retries < maxRetries) {
        await new Promise(resolve => setTimeout(resolve, 100));
        retries++;
      }
      wasInitialized = retries > 0 && retries < maxRetries;
    }

    if (this._view) {
      // 确保 webview 可见
      this._view.show?.(true);
      
      // 如果 webview 刚刚初始化，等待一下确保 HTML 已加载
      if (wasInitialized) {
        await new Promise(resolve => setTimeout(resolve, 200));
      }
      
      const message: ShowTransifyViewMessage = {
        type: 'MSG_SHOW_TRANSIFY_VIEW',
        payload: {
          type: 'add',
          selectedText,
        },
      };
      this?._view?.webview?.postMessage(message);
    } else {
      console.error('showAddTransifyView failed, "this._view" not init yet after retries!');
      vscode.window.showWarningMessage(
        'Transify panel is not ready yet. Please open it manually from the Activity Bar first, then try the command again.'
      );
    }
  }

  // ---------------- Start 处理来自 webview 的事件 ---------------------------

  /**
   * Add new transify keys and sync to Google sheet
   * @param data new transify keys data
   */
  public async msgReqAddTransify(data: ReqAddTransifyMessage) {
    const { resource, transifyKeyMap, sync2GoogleSheet, sheetTitle, isUpdate } = data.payload;
    const { reqId } = data;
    const res = await this.transifyProvider.addTransifyKey({
      transifyKeyMap,
      resource,
      isUpdate, 
    });

    if (sync2GoogleSheet && res.success) {
      const spreadsheetId = this.driveExtensionSettings.getGoogleSpreadSheetId();
      await this.googleSheetProvider.appendTransifyKeys({
        spreadsheetId,
        sheetTitle,
        resource,
        transifyKeyMap,
        isUpdate,
      });
    }

    const message: AddTransifyDoneMessage = {
      reqId,
      type: 'MSG_ADD_TRANSIFY_DONE',
      payload: res,
    };
    this?._view?.webview?.postMessage(message);
  }

  /**
   * Get transify keys from resources or coleections
   * @param data resources or collections
   * @returns
   */
  public async msgReqGetTransify(data: ReqGetTransifyMessage) {
    const { resources, collections, utmCollections } = data.payload;
    const { reqId } = data;
    // TODO 目前只支持获取单个 resouce，后续要支持批量获取多个
    if (resources?.length) {
      const res = await this.transifyProvider.getTransifyKeys({
        resource: resources[0],
      });
      const message: GetTransifyDoneMessage = {
        reqId,
        type: 'MSG_GET_TRANSIFY_DONE',
        payload: res,
      };
      this?._view?.webview?.postMessage(message);
      return;
    }
    if (collections?.length) {
      const res = await this.transifyProvider.getCollectionsAndResources({
        translatorConfig: {
          collections,
          resources: [],
          lazyCollections: [],
          lazyResources: [],
          utmCollections: [],
          utmLazyCollections: [],
        },
      });
      const message: GetTransifyDoneMessage = {
        reqId,
        type: 'MSG_GET_TRANSIFY_DONE',
        payload: res,
      };
      this?._view?.webview?.postMessage(message);
      return;
    }
    if (utmCollections?.length) {
      const res = await this.transifyProvider.getCollectionsAndResources({
        translatorConfig: {
          collections: [],
          resources: [],
          lazyCollections: [],
          lazyResources: [],
          utmCollections,
          utmLazyCollections: [],
        },
      });
      const message: GetTransifyDoneMessage = {
        reqId,
        type: 'MSG_GET_TRANSIFY_DONE',
        payload: res,
      };
      this?._view?.webview?.postMessage(message);
      return;
    }
  }

  /**
   * Get config setting and transify keys.
   */
  public async msgReqInitTransify(data: ReqInitTransify) {
    const { reqId, payload } = data;
    const { language } = payload;
    const { success, errorMessage } = await this.transifyProvider.initTransify(true, language);
    const message: GetTransifyDoneMessage = {
      reqId,
      type: 'MSG_GET_TRANSIFY_DONE',
      payload: {
        success,
        errorMessage,
        transifyMap: this.transifyProvider.transifyMap,
        keyPrefix: this.transifyProvider.keyPrefix,
        currentTranslatorConfigPath: this.transifyProvider.currentTranslatorConfigPath,
        translatorConfigMap: this.transifyProvider.translatorConfigMap,
      },
    };
    this?._view?.webview?.postMessage(message);
  }

  public async msgReqGetJiraId(data: ReqGetJiraIdMessage) {
    const { reqId } = data;
    const currentTranslatorConfigPath = this.transifyProvider.currentTranslatorConfigPath;
    const projectPath = currentTranslatorConfigPath.split('/').slice(0, -1).join('/');
    const { jiraId, branchName } = await getJiraIdFromCurrentBranch(projectPath);
    const message: GetJiraIdDoneMessage = {
      reqId,
      type: 'MSG_GET_JIRA_ID_DONE',
      payload: {
        success: true,
        errorMessage: '',
        jiraId,
        branchName,
      },
    };
    this?._view?.webview?.postMessage(message);
  }

  public async msgReqCheckGoogleCredentials(data: ReqCheckGoogleCredentialsMessage) {
    if (!this.credentialsConfigurator) {
      const message: CheckGoogleCredentialsDoneMessage = {
        type: 'MSG_CHECK_GOOGLE_CREDENTIALS_DONE',
        payload: {
          success: false,
          errorMessage: 'Credentials configurator not available',
          configured: false,
        },
        reqId: data.reqId,
      };
      this._view?.webview.postMessage(message);
      return;
    }

    try {
      await this.credentialsConfigurator.authenticator.checkCredentialsConfigured();
      const message: CheckGoogleCredentialsDoneMessage = {
        type: 'MSG_CHECK_GOOGLE_CREDENTIALS_DONE',
        payload: {
          success: true,
          configured: true,
        },
        reqId: data.reqId,
      };
      this._view?.webview.postMessage(message);
    } catch (error) {
      const message: CheckGoogleCredentialsDoneMessage = {
        type: 'MSG_CHECK_GOOGLE_CREDENTIALS_DONE',
        payload: {
          success: true,
          configured: false,
          errorMessage: error instanceof Error ? error.message : String(error),
        },
        reqId: data.reqId,
      };
      this._view?.webview.postMessage(message);
    }
  }

  public async msgReqConfigureGoogleCredentials(data: ReqConfigureGoogleCredentialsMessage) {
    if (!this.credentialsConfigurator) {
      const message: ConfigureGoogleCredentialsDoneMessage = {
        type: 'MSG_CONFIGURE_GOOGLE_CREDENTIALS_DONE',
        payload: {
          success: false,
          errorMessage: 'Credentials configurator not available',
        },
        reqId: data.reqId,
      };
      this._view?.webview.postMessage(message);
      return;
    }

    try {
      await this.credentialsConfigurator.configureCredentials();
      const message: ConfigureGoogleCredentialsDoneMessage = {
        type: 'MSG_CONFIGURE_GOOGLE_CREDENTIALS_DONE',
        payload: {
          success: true,
          errorMessage: '',
        },
        reqId: data.reqId,
      };
      this._view?.webview.postMessage(message);
    } catch (error) {
      const message: ConfigureGoogleCredentialsDoneMessage = {
        type: 'MSG_CONFIGURE_GOOGLE_CREDENTIALS_DONE',
        payload: {
          success: false,
          errorMessage: error instanceof Error ? error.message : String(error),
        },
        reqId: data.reqId,
      };
      this._view?.webview.postMessage(message);
    }
  }

  public async msgReqGetSettingConfig(data: ReqGetSettingConfigMessage) {
    const { reqId } = data;
    const settingConfig = await this.driveExtensionSettings.getSettingConfig();
    const message: GetSettingConfigDoneMessage = {
      reqId,
      type: 'MSG_GET_SETTING_CONFIG_DONE',
      payload: {
        success: true,
        errorMessage: '',
        ...settingConfig,
      },
    };
    this?._view?.webview?.postMessage(message);
  }

  public async msgReqUpdateTranslatorConfig(data: ReqUpdateTranslatorConfigMessage) {
    const { reqId, payload } = data;
    const {success, errorMessage} = await this.transifyProvider.updateCurrentTranslatorConfig(payload.currentTranslatorConfigPath);
    const message: UpdateTranslatorConfigDoneMessage = {
      reqId,
      type: 'MSG_UPDATE_TRANSLATOR_CONFIG_DONE',
      payload: {
        success,
        errorMessage,
        transifyMap: this.transifyProvider.transifyMap,
        currentTranslatorConfigPath: this.transifyProvider.currentTranslatorConfigPath,
      },
    };
    this?._view?.webview?.postMessage(message);
  }

  // ---------------- End 处理来自 webview 的事件 ---------------------------

  /**
   * 初始化或每次激活该 webview 时都会被触发
   */
  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    this._view = webviewView;

    webviewView.webview.options = {
      // Allow scripts in the webview
      enableScripts: true,
      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    // 监听来自 webview 的事件
    webviewView.webview.onDidReceiveMessage(data => {
      switch (data.type) {
        case MsgFromWebview.MSG_REQ_INIT_TRANSIFY:
          this.msgReqInitTransify(data);
          break;
        case MsgFromWebview.MSG_REQ_ADD_TRANSIFY:
          this.msgReqAddTransify(data);
          break;
        case MsgFromWebview.MSG_REQ_GET_TRANSIFY:
          this.msgReqGetTransify(data);
          break;
        case MsgFromWebview.MSG_REQ_RELOAD:
          vscode.commands.executeCommand('workbench.action.webview.reloadWebviewAction');
          break;
        case MsgFromWebview.MSG_REQ_GET_JIRA_ID:
          this.msgReqGetJiraId(data);
          break;
        case MsgFromWebview.MSG_REQ_GET_SETTING_CONFIG:
          this.msgReqGetSettingConfig(data);
          break;
        case MsgFromWebview.MSG_REQ_UPDATE_TRANSLATOR_CONFIG:
          this.msgReqUpdateTranslatorConfig(data);
          break;
        case MsgFromWebview.MSG_REQ_OPEN_SETTINGS:
          vscode.commands.executeCommand('workbench.action.openSettingsJson');
          break;
        case MsgFromWebview.MSG_REQ_CHECK_GOOGLE_CREDENTIALS:
          this.msgReqCheckGoogleCredentials(data);
          break;
        case MsgFromWebview.MSG_REQ_CONFIGURE_GOOGLE_CREDENTIALS:
          this.msgReqConfigureGoogleCredentials(data);
          break;
        // case 'colorSelected': {
        //   vscode.window.activeTextEditor?.insertSnippet(new vscode.SnippetString(`#${data.value}`));
        //   break;
        // }
        // TODO 查看是否有可以主动触发插件打开的方式
        // vscode.commands.getCommands().then(allCommands => {
        //   console.log(
        //     '所有命令：',
        //     // allCommands.sort(),
        //     allCommands.filter(
        //       item =>
        //         item.includes('activitybar') ||
        //         item.includes('view') ||
        //         item.includes('reveal') ||
        //         item.includes('active')
        //     )
        //   );
        // });
      }
    });
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    const extensionUri = this._extensionUri;
    const bundleScriptPath = utils.getUri(webview, extensionUri, ['out', 'app', 'bundle.js']);
    // const cssPath = utils.getUri(webview, extensionUri, ['webview-ui', 'antd.min.css']);
    // const cssPath = utils.getUri(webview, extensionUri, ['webview-ui', 'antd.dark.min.css']);
    // <link rel="stylesheet" type="text/css" href="${cssPath}">

    return `<!DOCTYPE html>
			<html lang="en">
			<head>
				<meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Transify hello</title>
			</head>
			<body>
        <div id="root"></div>
        <script>
          const vscode = acquireVsCodeApi();
        </script>
        <script src="${bundleScriptPath}"></script>    
			</body>
			</html>`;
  }
}
