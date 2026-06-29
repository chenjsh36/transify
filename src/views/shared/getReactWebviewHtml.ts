import * as vscode from 'vscode';
import * as utils from '../../utils';

export const getReactWebviewHtml = ({
  webview,
  extensionUri,
  scriptPath,
  title,
}: {
  webview: vscode.Webview;
  extensionUri: vscode.Uri;
  scriptPath: string[];
  title: string;
}) => {
  const bundleScriptPath = utils.getUri(webview, extensionUri, scriptPath);
  const nonce = `${Date.now()}-${Math.random().toString(16).slice(2)}`;

  return `<!DOCTYPE html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta
          http-equiv="Content-Security-Policy"
          content="default-src 'none'; img-src ${webview.cspSource} https: data:; style-src ${webview.cspSource} 'unsafe-inline'; font-src ${webview.cspSource}; script-src ${webview.cspSource} 'nonce-${nonce}';"
        >
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>${title}</title>
      </head>
      <body>
        <div id="root"></div>
        <script nonce="${nonce}">
          const vscode = acquireVsCodeApi();
        </script>
        <script nonce="${nonce}" src="${bundleScriptPath}"></script>
      </body>
    </html>`;
};
