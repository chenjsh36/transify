import { workspace, WorkspaceConfiguration, ConfigurationTarget } from 'vscode';

const EXTENSION_SETTINGS_GROUP = 'transify';
const TRANSIFY_TOKEN = 'token';
const TRANSIFY_KEY_PREFIX = 'keyPrefix';
const GOOGLE_SPREAD_SHEET_ID = 'spreadsheetId';
const RESOURCE_PROJECT_MAP = 'resourceProjectMap';
const MISSING_CREDENTIALS = 'alertMissingCredentials';
const ENABLE_LOCAL_CACHE = 'enableLocalCache';
const CACHE_TTL_HOURS = 'cacheTtlHours';
const TRANSLATION_STATUS_DEFAULT_LANGUAGE_CODES = 'translationStatusDefaultLanguageCodes';

export interface SettingConfigProps {
  token?: string;
  keyPrefix?: string;
  spreadsheetId?: string;
  resourceProjectMap?: Record<string, string>;
  enableLocalCache?: boolean;
  cacheTtlHours?: number;
  translationStatusDefaultLanguageCodes?: string[];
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

  getResourceProjectMap(): Record<string, string> {
    return settingsGroup().get<Record<string, string>>(RESOURCE_PROJECT_MAP, {});
  }

  getEnableLocalCache(): boolean {
    return settingsGroup().get<boolean>(ENABLE_LOCAL_CACHE, false);
  }

  getCacheTtlHours(): number {
    return settingsGroup().get<number>(CACHE_TTL_HOURS, 24);
  }

  getTranslationStatusDefaultLanguageCodes(): string[] {
    return settingsGroup().get<string[]>(TRANSLATION_STATUS_DEFAULT_LANGUAGE_CODES, []);
  }

  updateTranslationStatusDefaultLanguageCodes(value: string[]): Thenable<void> {
    return settingsGroup().update(
      TRANSLATION_STATUS_DEFAULT_LANGUAGE_CODES,
      value,
      ConfigurationTarget.Workspace
    );
  }

  getSettingConfig(): SettingConfigProps {
    return {
      token: this.getTransifyToken(),
      keyPrefix: this.getKeyPrefix(),
      spreadsheetId: this.getGoogleSpreadSheetId(),
      resourceProjectMap: this.getResourceProjectMap(),
      enableLocalCache: this.getEnableLocalCache(),
      cacheTtlHours: this.getCacheTtlHours(),
      translationStatusDefaultLanguageCodes: this.getTranslationStatusDefaultLanguageCodes(),
    };
  }
}

function settingsGroup(): WorkspaceConfiguration {
  return workspace.getConfiguration(EXTENSION_SETTINGS_GROUP);
}
