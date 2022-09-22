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
    public googleSheetProvider: GoogleSheetProvider
  ) {
    this._extensionUri = extensionUri;
  }

  /**
   * 展示添加 Transify 的面板，并提供当前用户选择的文本作为 key
   */
  public showAddTransifyView(selectedText: string = '') {
    if (this._view) {
      this._view.show?.(true);
      const message: ShowTransifyViewMessage = {
        type: 'MSG_SHOW_TRANSIFY_VIEW',
        payload: {
          type: 'add',
          selectedText,
        },
      };
      this?._view?.webview?.postMessage(message);
    } else {
      console.error('showAddTransifyView failed, "this._view" not init yet!');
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
    const { resources, collections } = data.payload;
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
