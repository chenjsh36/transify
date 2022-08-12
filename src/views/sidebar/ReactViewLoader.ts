const fs = require('fs');
import * as vscode from 'vscode';
import {
  reqGetTransifyKeys,
  reqAddTransifyKeys,
  TransifyKeyMap,
  defaultResource,
} from '../../apis/transify';
import {
  reqGetCollection,
  reqGetCollectionsAndResouces,
  ReqGetCollectionsAndResoucesResponse,
  Translation,
} from '../../apis/tsp';
import * as utils from '../../utils';
import * as MsgFromWebview from '../../constants/messageFromWebview';
import {
  AddTransifyDoneMessage,
  GetTransifyDoneMessage,
  ShowTransifyViewMessage,
} from '../../types/messageFromExt';
import {
  ReqAddTransifyMessage,
  ReqGetTransifyMessage,
  ReqInitTransify,
} from '../../types/messageFromWebview';
import { getKeyPrefixFromSetting } from '../../utils/configuration';

export interface TransifyMap {
  resource: {
    [resource: string]: TransifyKeyMap;
  };
  collection: {
    [resource: string]: TransifyKeyMap;
  };
}

export interface TranslatorConfig {
  resources: string[];
  collections: string[];
  lazyResources: string[];
  lazyCollections: string[];
}

// this method is called when your extension is activated
// your extension is activated the very first time the command is executed
export class TransifySider implements vscode.WebviewViewProvider {
  public static readonly viewType = 'transifySideBar';

  private _extensionUri: vscode.Uri;
  private _view?: vscode.WebviewView;
  private inited?: boolean;
  private transifyMap: TransifyMap = {
    resource: {},
    collection: {},
  };
  private translatorConfig: TranslatorConfig = {
    resources: [],
    collections: [],
    lazyResources: [],
    lazyCollections: [],
  };
  private keyPrefix: string = '';

  constructor(private readonly extensionUri: vscode.Uri) {
    this._extensionUri = extensionUri;
    this.inited = false;
    this.initTransify();
  }

  public updateTransifyMap(resource: string, transifyKeyMap: TransifyKeyMap) {
    this.transifyMap.resource[resource] = transifyKeyMap;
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

  public async initTransify(forceUpdate?: boolean) {
    let success = true;
    let errorMessage = '';
    // 首次加载或强制更新时，重新读取配置和获取翻译
    if (!this.inited || forceUpdate) {
      this.keyPrefix = getKeyPrefixFromSetting();
      try {
        await this.getTranslatorConfig();
      } catch (e: any) {
        success = false;
        errorMessage = e?.message || `Get transify config failed.`;
      }
      if (success) {
        const res = await this.getCollectionsAndResources({
          translatorConfig: this.translatorConfig,
        });
        success = res.success;
        errorMessage = res.errorMessage;
        this.inited = true;
      }
    }

    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  public async getTranslatorConfig() {
    const values = await vscode.workspace.findFiles('module.json', '/node_modules/', 1);
    if (values.length) {
      return new Promise<void>((resolve, reject) => {
        fs.readFile(values[0].path, 'utf-8', (err: any, data: string) => {
          if (err) {
            console.error(err);
            reject();
            return;
          }
          let translator = {
            resources: [],
            collections: [],
            lazyResources: [],
            lazyCollections: [],
          };
          try {
            const moduleJson = JSON.parse(data);
            this.translatorConfig = {
              ...translator,
              ...(moduleJson?.translator ?? {}),
            };
            resolve();
          } catch (e) {
            console.error(e);
            reject();
          }
        });
      });
    }
    return await Promise.reject();
  }

  public async getCollectionsAndResources({
    translatorConfig,
  }: {
    translatorConfig: TranslatorConfig;
  }) {
    let success = false;
    let errorMessage = '';

    const { resources, collections, lazyCollections, lazyResources } = translatorConfig;
    const res = await reqGetCollectionsAndResouces({
      language: 'en',
      resources: [...resources], // , ...lazyResources],
      collections: [...collections], // , ...lazyCollections],
    });
    if (res?.status && res?.status >= 200 && res?.status < 300) {
      // 请求成功
      const { translations } = res?.data as ReqGetCollectionsAndResoucesResponse;
      const collections: { [id: string]: TransifyKeyMap } = {};
      const resources: { [id: string]: TransifyKeyMap } = {};

      Object.keys(translations.collection ?? {}).forEach((collectionId: string) => {
        collections[collectionId] = {};

        const keyMap = translations.collection?.[collectionId] ?? {};
        Object.keys(keyMap).forEach((key: string) => {
          const content = keyMap[key];
          if (typeof content === 'object') {
            collections[collectionId][key] = content?.one ?? '';
            return;
          }
          collections[collectionId][key] = content;
        });
      });

      Object.keys(translations.resource ?? {}).forEach((resourceId: string) => {
        resources[resourceId] = {};

        const keyMap = translations.resource?.[resourceId] ?? {};
        Object.keys(keyMap).forEach((key: string) => {
          const content = keyMap[key];
          if (typeof content === 'object') {
            resources[resourceId][key] = content?.one ?? '';
            return;
          }
          resources[resourceId][key] = content;
        });
      });

      this.transifyMap.collection = {
        ...this.transifyMap.collection,
        ...collections,
      };

      this.transifyMap.resource = {
        ...this.transifyMap.resource,
        ...resources,
      };
      success = true;
    } else {
      success = false;
      errorMessage = res?.errorMessage || `Req tsp transify keys failed.`;
    }
    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  public async addTransifyKey({
    transifyKeyMap = {},
    resource = defaultResource,
  }: {
    transifyKeyMap: TransifyKeyMap;
    resource: string;
  }) {
    let addSuccess = false;
    let errorMessage = '';
    let res;
    try {
      res = await reqAddTransifyKeys({
        resource,
        transifyKeyMap,
      });
      if (res?.status >= 200 && res?.status < 300) {
        addSuccess = true;
      }
    } catch (e: any) {
      console.error('reqAddTransifyKeys failed', e);
      errorMessage = e?.message || `Add transify key failed.`;
    }
    utils.showMessage(
      `Add transify key [${Object.keys(transifyKeyMap)}] ${addSuccess ? 'success' : 'failed'}.`
    );
    return {
      success: addSuccess,
      errorMessage,
    };
  }

  public async getTransifyKeys({ resource }: { resource: string }) {
    let success = false;
    let errorMessage = '';
    try {
      const res = await reqGetTransifyKeys({ resource });
      if (res?.status && res?.status >= 200 && res?.status < 300) {
        // 请求成功
        this.updateTransifyMap(resource, res?.data ?? {});
        success = true;
      }
    } catch (e: any) {
      errorMessage = e?.message || `Get resource [${resource}] transify keys failed.`;
    }
    return {
      success,
      errorMessage,
      transifyMap: this.transifyMap,
    };
  }

  // ---------------- Start 处理来自 webview 的事件 ---------------------------

  public async msgReqAddTransify(data: ReqAddTransifyMessage) {
    const { resource, transifyKeyMap } = data.payload;
    const { reqId } = data;
    const res = await this.addTransifyKey({
      transifyKeyMap,
      resource,
    });
    const message: AddTransifyDoneMessage = {
      reqId,
      type: 'MSG_ADD_TRANSIFY_DONE',
      payload: res,
    };
    this?._view?.webview?.postMessage(message);
  }

  public async msgReqGetTransify(data: ReqGetTransifyMessage) {
    const { resources, collections } = data.payload;
    const { reqId } = data;
    // TODO 目前只支持获取单个 resouce，后续要支持批量获取多个
    if (resources?.length) {
      const res = await this.getTransifyKeys({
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
      const res = await this.getCollectionsAndResources({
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

  public async msgReqInitTransify(data: ReqInitTransify) {
    const { reqId } = data;
    const { success, errorMessage } = await this.initTransify(true);
    const message: GetTransifyDoneMessage = {
      reqId,
      type: 'MSG_GET_TRANSIFY_DONE',
      payload: {
        success,
        errorMessage,
        transifyMap: this.transifyMap,
        keyPrefix: this.keyPrefix,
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
