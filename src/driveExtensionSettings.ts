import { workspace, WorkspaceConfiguration, ConfigurationTarget } from 'vscode';

const EXTENSION_SETTINGS_GROUP = 'transify';
const TRANSIFY_TOKEN = 'token';
const TRANSIFY_KEY_PREFIX = 'keyPrefix';
const GOOGLE_SPREAD_SHEET_ID = 'spreadsheetId';
const MISSING_CREDENTIALS = 'alertMissingCredentials';

export interface SettingConfigProps {
  token?: string;
  keyPrefix?: string;
  spreadsheetId?: string;
}

export class DriveExtensionSettings {
  isAlertMissingCredentials(): boolean | undefined {
    return settingsGroup().get<boolean>(MISSING_CREDENTIALS, true);
  }

  updateAlertMissingCredentials(value: boolean): Thenable<void> {
    return settingsGroup().update(MISSING_CREDENTIALS, value, ConfigurationTarget.Global);
  }

  getTransifyToken(): string {
    return settingsGroup().get<string>(TRANSIFY_TOKEN, "");
  }

  getKeyPrefix(): string {
    return settingsGroup().get<string>(TRANSIFY_KEY_PREFIX, "");
  }

  getGoogleSpreadSheetId(): string {
    return settingsGroup().get<string>(GOOGLE_SPREAD_SHEET_ID, "");
  }

  getSettingConfig(): SettingConfigProps {
    return {
      token: this.getTransifyToken(),
      keyPrefix: this.getKeyPrefix(),
      spreadsheetId: this.getGoogleSpreadSheetId(),
    };
  }
}

function settingsGroup(): WorkspaceConfiguration {
  return workspace.getConfiguration(EXTENSION_SETTINGS_GROUP);
}
