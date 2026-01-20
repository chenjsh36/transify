import * as vscode from 'vscode';
import { TransifyProvider } from '../transify/transifyProvider';
import { getTransifyResourceUrl } from '../utils/configuration';

export class TsHoverProvider implements vscode.HoverProvider {
  constructor(public transifyProvider: TransifyProvider) {}

  public provideHover(
    document: vscode.TextDocument, position: vscode.Position, token: vscode.CancellationToken) {
      const { line, character } = position;
      const lineIns = document.lineAt(line);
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
      if (!exist) {
        return null;
      }
      const resourceUrl =
        targetResourceType === 'resource'
          ? getTransifyResourceUrl(targetResourceId)
          : targetResourceType === 'collection'
            ? `https://tsp.i.seller.shopee.io/collection/detail/${targetResourceId}`
            : `https://space.shopee.io/webfe/tm`; // TODO: 目前获取不到 collection id 对应的 project id，暂时使用首页跳转的方式
      return new vscode.Hover(new vscode.MarkdownString(`**${transifyKey}**\n\n\`\`\`${targetTranslation}\`\`\`\n\nfrom [${targetResourceType}-${targetResourceId}](${resourceUrl})`));
  }
}

function getStringInLine(lineText: string, character: number) {
  const regexp = /\"(.+?)\"/ig;
  const regexp2 = /\'(.+?)\'/ig;
  const execResults = getMatchResults(regexp, lineText);
  const execResults2 = getMatchResults(regexp2, lineText);
  // 处理一行有多个的场景
  // 处理一行有两种模式的场景
  // 处理 :content="$t('ps_edit_text_reach_limit_not_publish')"> 这种嵌套的场景
  const execResultMatch = execResults.find(item => item.index <= character && item.index + item[0].length >= character);
  const execResult2Match = execResults2.find(item => item.index <= character && item.index + item[0].length >= character);
  if (execResultMatch === null && execResult2Match === null) {
    return null;
  }
  if (execResultMatch && execResult2Match) {
    return execResultMatch.index > execResult2Match.index ? execResultMatch[1] : execResult2Match[1];
  }
  if (execResultMatch) {
    return execResultMatch[1];
  }
  if (execResult2Match) {
    return execResult2Match[1];
  }
  return null;
}

function getMatchResults(regexp: RegExp, value: string) {
  const result: RegExpExecArray[] = [];
  let hasNext = true;

  while (hasNext) {
    const execResult = regexp.exec(value);
    if (execResult === null) {
      hasNext = false;
    } else {
      result.push(execResult);
    }
  }

  return result;
}