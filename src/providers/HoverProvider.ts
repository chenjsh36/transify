import * as vscode from 'vscode';
import { TransifyProvider } from '../transify/transifyProvider';

export class TsHoverProvider implements vscode.HoverProvider {
  constructor(public transifyProvider: TransifyProvider) {}

  public provideHover(
    document: vscode.TextDocument, position: vscode.Position, token: vscode.CancellationToken) {
      const { line, character } = position;
      const lineIns = document.lineAt(line);
      console.log('line text:', lineIns.text, lineIns, position);
      if (lineIns.isEmptyOrWhitespace) {
        return null;
      }
      const lineText = lineIns.text; 

      const transifyKey = getStringInLine(lineText, character);
      if (!transifyKey) {
        return;
      }
      const {
        exist,
        targetResourceId,
        targetResourceType,
        targetTranslation,
      } = this.transifyProvider.searchByKey(transifyKey);
      console.log('transifyKey search result:', transifyKey, exist, targetTranslation);
      if (!exist) {
        return null;
      }
      const resourceUrl = targetResourceType === 'resource' ? `https://transify.sea.com/resources/${targetResourceId}` : `https://tsp.i.seller.shopee.io/collection/detail/${targetResourceId}`;
      return new vscode.Hover(new vscode.MarkdownString(`**${transifyKey}**\n\n${targetTranslation}\n\nfrom [${targetResourceType}-${targetResourceId}](${resourceUrl})`));
  }
}

function getStringInLine(lineText: string, character: number) {
  const regexp = /\"(.+?)\"/ig;
  const regexp2 = /\'(.+?)\'/ig;
  const execResult = regexp.exec(lineText);
  const execResult2 = regexp2.exec(lineText);
  if (execResult === null && execResult2 === null) {
    return null;
  }
  if (execResult && execResult.index <= character && execResult.index + execResult[0].length >= character) {
    return execResult[1];
  }
  if (execResult2 && execResult2.index <= character && execResult2.index + execResult2[0].length >= character) {
    return execResult2[1];
  }
  return null;
}