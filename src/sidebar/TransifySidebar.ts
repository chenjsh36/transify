import * as vscode from "vscode";
import {
  reqGetTransifyKeys,
  reqAddTransifyKeys,
  TransifyKeyMap,
  defaultResource,
} from "../apis/transify";
import { getUri } from "../utilities/getUri";

interface TransifyMap {
  [resouceId: string]: TransifyKeyMap;
}

// Message Type send to webview
export const MSG_SHOW_TRANSIFY_KEYS_VIEW = "MSG_SHOW_TRANSIFY_KEYS_VIEW";
export const MSG_GET_TRANSIFY_KEYS = "MSG_GET_TRANSIFY_KEYS";
export const MSG_ADD_TRANSIFY_KEYS = "MSG_ADD_TRANSIFY_KEYS";

// Message Type receive from webview
export const MSG_WB_ADD_TRANSIFY_KEYS = "MSG_WB_ADD_TRANSIFY_KEYS";

export class TransifySider implements vscode.WebviewViewProvider {
  public static readonly viewType = "transifySideBar";

  private _extensionUri: vscode.Uri;
  private _view?: vscode.WebviewView;
  private defaultSelectedText: string = "";

  private transifyMap: TransifyMap = {};

  constructor(private readonly extensionUri: vscode.Uri) {
    console.log("constructor");
    this._extensionUri = extensionUri;
  }

  public updateTransifyMap(resource: string, transifyKeyMap: TransifyKeyMap) {
    this.transifyMap[resource] = transifyKeyMap;
  }

  public showAddTransifyKeyView(selectedText: string = "") {
    console.log("showAddTransifyKeyView");
    if (this._view) {
      this._view.show?.(true);
      this?._view?.webview?.postMessage({
        type: MSG_SHOW_TRANSIFY_KEYS_VIEW,
        payload: selectedText,
      });
    }
  }

  public async addTransifyKey({
    transifyKeyMap = {},
    resource = defaultResource,
  }: {
    transifyKeyMap: TransifyKeyMap;
    resource: string;
  }) {
    console.log("addTransifyKey");
    this?._view?.webview?.postMessage({
      type: MSG_ADD_TRANSIFY_KEYS,
      payload: {
        loading: true,
      },
    });

    let addSuccess = false;
    try {
      const res = await reqAddTransifyKeys({
        resource,
        transifyKeyMap,
      });
      if (res?.status >= 200 && res?.status < 300) {
        addSuccess = true;
      } else {
        addSuccess = false;
      }
    } catch (e) {
      addSuccess = false;
    }
    vscode.window.showInformationMessage(`Add transify key [${Object.keys(transifyKeyMap)}] ${addSuccess ? 'success': 'failed'}.`);
    this?._view?.webview?.postMessage({
      type: MSG_ADD_TRANSIFY_KEYS,
      payload: {
        loading: false,
        addSuccess,
      },
    });
  }

  public async getTransifyKeys(resource: string = defaultResource) {
    console.log("getTransifyKeys");

    this?._view?.webview?.postMessage({
      type: MSG_GET_TRANSIFY_KEYS,
      payload: {
        loading: true,
      },
    });

    try {
      const res = await reqGetTransifyKeys({ resource });
      console.log("getTransifyKeys res:", res);
      if (res?.status && res?.status >= 200 && res?.status < 300) {
        // 请求成功
        this.updateTransifyMap(resource, res?.data ?? {});
      }
    } catch (e) {
      console.log("getTransifyKeys err:", e);
    }
    this?._view?.webview?.postMessage({
      type: MSG_GET_TRANSIFY_KEYS,
      payload: {
        loading: false,
        transifyMap: this.transifyMap,
      },
    });
  }

  private _getHtmlForWebview(webview: vscode.Webview) {
    const extensionUri = this._extensionUri;
    const toolkitUri = getUri(webview, extensionUri, [
      "node_modules",
      "@vscode",
      "webview-ui-toolkit",
      "dist",
      "toolkit.js", // A toolkit.min.js file is also available
    ]);
    const mainUri = getUri(webview, extensionUri, ["webview-ui", "main.js"]);

    // Get the local path to main script run in the webview, then convert it to a uri we can use in the webview.
    // const scriptUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'main.js'));

    // Do the same for the stylesheet.
    // const styleResetUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'reset.css'));
    // const styleVSCodeUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'vscode.css'));
    // const styleMainUri = webview.asWebviewUri(vscode.Uri.joinPath(this._extensionUri, 'media', 'main.css'));

    // Use a nonce to only allow a specific script to be run.
    // const nonce = getNonce();

    return `<!DOCTYPE html>
			<html lang="en">
			<head>
				<meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <script type="module" src="${toolkitUri}"></script>
        <script type="module" src="${mainUri}"></script>
        <title>Transify</title>
			</head>
			<body>
        <vscode-panels aria-label="Default">
          <vscode-panel-tab id="add-tab">Add</vscode-panel-tab>
          <vscode-panel-tab id="search-tab">Search</vscode-panel-tab>
          <vscode-panel-tab id="setting-tab">Setting</vscode-panel-tab>

          <vscode-panel-view id="add-content">
            <div>
              <div>
                <vscode-text-field style="width: 100%"id="add-resource-input" value=${defaultResource}>Resource</vscode-text-field>
              </div>
              <div>
                <vscode-text-field style="width: 100%" id="add-transify-key-input" autofocus value="sl_">Transify Key</vscode-text-field>
              </div>
              <div>
                <vscode-text-field style="width: 100%" id="add-transify-content-input" value="sl_">Transify Content</vscode-text-field>
              </div>
              <vscode-button id="add-transify-submit" >Add</vscode-button>
            </div>
          </vscode-panel-view>

          <vscode-panel-view id="search-content">
            <div>
              <div>
                <vscode-text-field style="width: 100%"id="search-resource-input" value=${defaultResource}>Resource</vscode-text-field>
              </div>
              <div>
                <vscode-text-field style="width: 100%" id="search-prefix-input" autofocus value="sl_">Prefix Key</vscode-text-field>
              </div>
              <vscode-button id="search-transify-submit" >Search</vscode-button>
              <div>
                <vscode-text-area id="transifyMapField">Key response</vscode-text-area>
              </div>
              <table border="1" id="search-transify-table">
                <tbody>
                  <tr>
                    <th>Key （sl_xxx)</th>
                    <th>Resource</th>
                    <th>content</th>
                    <th>mark</th>
                  </tr>
                  <tr>
                    <td>sl_key1</td>
                    <td><a href="https://transify.sea.com/resources/996">Seller_Listing</a></td>
                    <td>Key content</td>
                    <td>&nbsp</td>
                  </tr>
                  <tr>
                    <td>sl_key2</td>
                    <td><a href="https://transify.sea.com/resources/996">Seller_Listing</a></td>
                    <td>Key content 2</td>
                    <td>&nbsp</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </vscode-panel-view>

          <vscode-panel-view id="setting-content">
            Setting
          </vscode-panel-view>
        </vscode-panels>
			</body>
			</html>`;
  }

  public resolveWebviewView(
    webviewView: vscode.WebviewView,
    context: vscode.WebviewViewResolveContext,
    _token: vscode.CancellationToken
  ) {
    console.log("resolveWebviewView");
    this._view = webviewView;

    webviewView.webview.options = {
      // Allow scripts in the webview
      enableScripts: true,

      localResourceRoots: [this._extensionUri],
    };

    webviewView.webview.html = this._getHtmlForWebview(webviewView.webview);

    webviewView.webview.onDidReceiveMessage((data) => {
      console.log("webviewView.webview.onDidReceiveMessage", data);
      switch (data.type) {
        case "colorSelected": {
          vscode.window.activeTextEditor?.insertSnippet(
            new vscode.SnippetString(`#${data.value}`)
          );
          break;
        }
        case MSG_WB_ADD_TRANSIFY_KEYS:
          const { key, content, resource } = data.payload;
          this.addTransifyKey({
            transifyKeyMap: {[key]: content},
            resource,
          });
          break;
      }
    });
  }
}
