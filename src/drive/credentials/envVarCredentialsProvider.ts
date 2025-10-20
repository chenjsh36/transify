import * as os from 'os';
import { ICredentialsProvider } from './credentialsManager';

/**
 * 使用环境变量存储凭证
 * 最简单，完全兼容所有平台
 */
export class EnvVarCredentialsProvider implements ICredentialsProvider {
  private credentials: Map<string, string> = new Map();

  constructor() {
    this.loadFromEnv();
  }

  private loadFromEnv(): void {
    // 从环境变量加载凭证
    const credentials = process.env.TRANSIFY_CREDENTIALS;
    const tokens = process.env.TRANSIFY_TOKENS;
    
    if (credentials) {
      this.credentials.set('credentials', credentials);
    }
    if (tokens) {
      this.credentials.set('tokens', tokens);
    }
  }

  async getPassword(service: string, account: string): Promise<string | null> {
    const key = this.getStorageKey(service, account);
    return this.credentials.get(key) || null;
  }

  async setPassword(service: string, account: string, password: string): Promise<void> {
    const key = this.getStorageKey(service, account);
    this.credentials.set(key, password);
    
    // 提示用户设置环境变量
    this.showEnvVarInstructions(service, password);
  }

  async deletePassword(service: string, account: string): Promise<boolean> {
    const key = this.getStorageKey(service, account);
    return this.credentials.delete(key);
  }

  private getStorageKey(service: string, account: string): string {
    return `${service}:${account}`;
  }

  private showEnvVarInstructions(service: string, password: string): void {
    const envVarName = service.includes('Credentials') ? 'TRANSIFY_CREDENTIALS' : 'TRANSIFY_TOKENS';
    
    console.log(`
=== 环境变量配置说明 ===
为了在 Apple Silicon Mac 上正常工作，请设置以下环境变量：

export ${envVarName}='${password}'

或者添加到 ~/.zshrc 或 ~/.bashrc 文件中。
    `);
  }
}
