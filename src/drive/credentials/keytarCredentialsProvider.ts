import { ICredentialsProvider } from "./credentialsManager";
import * as vscode from 'vscode';

export class KeytarCredentialsProvider implements ICredentialsProvider {
    private useVSCodeStorage: boolean = false;
    private secretStorage?: vscode.SecretStorage;

    constructor(context?: vscode.ExtensionContext) {
        // 检测 keytar 是否可用
        this.detectKeytarAvailability();
        
        // 如果 keytar 不可用，使用 VSCode SecretStorage
        if (!this.useVSCodeStorage && context) {
            this.secretStorage = context.secrets;
        }
    }

    private detectKeytarAvailability(): void {
        try {
            // 尝试导入 keytar
            const keytar = require('keytar');
            // 如果导入成功，测试是否可用
            keytar.getPassword('__test__', '__test__');
            this.useVSCodeStorage = false;
        } catch (error) {
            console.warn('Keytar not available, using VSCode SecretStorage:', error);
            this.useVSCodeStorage = true;
        }
    }

    async getPassword(service: string, account: string): Promise<string | null> {
        if (this.useVSCodeStorage && this.secretStorage) {
            const key = `${service}:${account}`;
            return await this.secretStorage.get(key) || null;
        }
        
        try {
            const keytar = require('keytar');
            return await keytar.getPassword(service, account);
        } catch (error) {
            console.error('Error getting password:', error);
            return null;
        }
    }

    async setPassword(service: string, account: string, password: string): Promise<void> {
        if (this.useVSCodeStorage && this.secretStorage) {
            const key = `${service}:${account}`;
            await this.secretStorage.store(key, password);
            return;
        }
        
        try {
            const keytar = require('keytar');
            await keytar.setPassword(service, account, password);
        } catch (error) {
            console.error('Error setting password:', error);
            throw error;
        }
    }

    async deletePassword(service: string, account: string): Promise<boolean> {
        if (this.useVSCodeStorage && this.secretStorage) {
            const key = `${service}:${account}`;
            await this.secretStorage.delete(key);
            return true;
        }
        
        try {
            const keytar = require('keytar');
            return await keytar.deletePassword(service, account);
        } catch (error) {
            console.error('Error deleting password:', error);
            return false;
        }
    }
}