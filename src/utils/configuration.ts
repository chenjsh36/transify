import * as vscode from 'vscode';

type ConfigurationKey = 'token' | 'keyPrefix';

export const getKeyPrefixFromSetting = (): string => {
  const config = vscode.workspace.getConfiguration('transify').get('keyPrefix') as string;
  return config;
};
