import * as vscode from 'vscode';
import { ICredentialsProvider } from './credentialsManager';

/**
 * 使用 VSCode 内置的 SecretStorage API
 * 完全兼容 Apple Silicon，无需原生依赖
 */
export class VSCodeSecretStorageProvider implements ICredentialsProvider {
  private secretStorage: vscode.SecretStorage;

  constructor(context: vscode.ExtensionContext) {
    this.secretStorage = context.secrets;
  }

  async getPassword(service: string, account: string): Promise<string | null> {
    try {
      const key = this.getStorageKey(service, account);
      const value = await this.secretStorage.get(key);
      return value || null;
    } catch (error) {
      console.error('Error getting password from VSCode SecretStorage:', error);
      return null;
    }
  }

  async setPassword(service: string, account: string, password: string): Promise<void> {
    try {
      const key = this.getStorageKey(service, account);
      await this.secretStorage.store(key, password);
    } catch (error) {
      console.error('Error storing password in VSCode SecretStorage:', error);
      throw error;
    }
  }

  async deletePassword(service: string, account: string): Promise<boolean> {
    try {
      const key = this.getStorageKey(service, account);
      await this.secretStorage.delete(key);
      return true;
    } catch (error) {
      console.error('Error deleting password from VSCode SecretStorage:', error);
      return false;
    }
  }

  private getStorageKey(service: string, account: string): string {
    return `${service}:${account}`;
  }
}
