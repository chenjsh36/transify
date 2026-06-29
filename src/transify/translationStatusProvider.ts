import { window } from 'vscode';
import { GoogleSheetProvider, TransifySheetEntry } from '../drive/model/googleSheetProvider';
import {
  LanguageCode,
  SORTED_TRANSIFY_LANGUAGES,
  getLanguageLabelByCode,
} from '../constants/language';
import { DriveExtensionSettings } from '../driveExtensionSettings';
import { getJiraIdFromCurrentBranch } from '../utils/command';
import { TransifyProvider } from './transifyProvider';

export interface TranslationLanguageStatus {
  code: LanguageCode;
  label: string;
  translated: boolean;
  value: string;
}

export interface TranslationStatusItem {
  key: string;
  resourceId: string;
  resourceUrl: string;
  content: string;
  dev: string;
  updateTime: string;
  action: string;
  translatedCount: number;
  missingCount: number;
  statuses: TranslationLanguageStatus[];
}

export interface TranslationStatusSummary {
  totalKeys: number;
  fullyTranslatedKeys: number;
  partiallyTranslatedKeys: number;
  untranslatedKeys: number;
}

export interface TranslationStatusPayload {
  spreadsheetId: string;
  sheetTitle: string;
  jiraId: string;
  branchName: string;
  languages: Array<{ code: LanguageCode; label: string }>;
  items: TranslationStatusItem[];
  summary: TranslationStatusSummary;
}

export class TranslationStatusProvider {
  constructor(
    private readonly transifyProvider: TransifyProvider,
    private readonly googleSheetProvider: GoogleSheetProvider,
    private readonly settings: DriveExtensionSettings
  ) {}

  public async buildTranslationStatus({
    forceRefresh = false,
  }: {
    forceRefresh?: boolean;
  }): Promise<TranslationStatusPayload> {
    const spreadsheetId = this.settings.getGoogleSpreadSheetId();
    if (!spreadsheetId) {
      throw new Error('Please configure `transify.spreadsheetId` first.');
    }

    const currentTranslatorConfigPath = this.transifyProvider.currentTranslatorConfigPath;
    if (!currentTranslatorConfigPath) {
      throw new Error('Transify project is not initialized yet. Please open the sidebar and select a project first.');
    }
    const projectPath = currentTranslatorConfigPath.split('/').slice(0, -1).join('/');
    const { jiraId, branchName } = await getJiraIdFromCurrentBranch(projectPath);
    const sheetTitle = jiraId;

    if (!sheetTitle) {
      throw new Error('Cannot determine Jira ID from current git branch.');
    }

    const entries = await this.googleSheetProvider.getTransifySheetEntries({
      spreadsheetId,
      sheetTitle,
    });

    const resourceIds = Array.from(new Set(entries.map(item => item.resourceId).filter(Boolean)));
    const languages = SORTED_TRANSIFY_LANGUAGES.map(language => ({
      code: language.code,
      label: language.label,
    }));

    const translationsByLanguage: Record<string, Record<string, Record<string, string>>> = {};
    const warnings: string[] = [];
    for (const language of SORTED_TRANSIFY_LANGUAGES) {
      const result = await this.transifyProvider.getResourceTranslationsByLanguage({
        resourceIds,
        language: language.code,
        forceRefresh,
      });
      translationsByLanguage[language.code] = result.parsedResources;
      if (!result.success && result.errorMessage) {
        warnings.push(`${language.code}: ${result.errorMessage}`);
      }
    }

    if (warnings.length) {
      window.showWarningMessage(warnings.join(' | '));
    }

    const items = entries.map(entry => this.buildStatusItem(entry, translationsByLanguage));
    const summary = this.buildSummary(items);

    return {
      spreadsheetId,
      sheetTitle,
      jiraId,
      branchName,
      languages,
      items,
      summary,
    };
  }

  private buildStatusItem(
    entry: TransifySheetEntry,
    translationsByLanguage: Record<string, Record<string, Record<string, string>>>
  ): TranslationStatusItem {
    const statuses: TranslationLanguageStatus[] = SORTED_TRANSIFY_LANGUAGES.map(language => {
      const resourceTranslations = translationsByLanguage[language.code]?.[entry.resourceId] ?? {};
      const value = resourceTranslations?.[entry.key] ?? '';
      return {
        code: language.code,
        label: getLanguageLabelByCode(language.code),
        translated: typeof value === 'string' && value.trim().length > 0,
        value,
      };
    });

    const translatedCount = statuses.filter(item => item.translated).length;
    const missingCount = statuses.length - translatedCount;

    return {
      ...entry,
      translatedCount,
      missingCount,
      statuses,
    };
  }

  private buildSummary(items: TranslationStatusItem[]): TranslationStatusSummary {
    let fullyTranslatedKeys = 0;
    let partiallyTranslatedKeys = 0;
    let untranslatedKeys = 0;

    items.forEach(item => {
      if (item.translatedCount === item.statuses.length) {
        fullyTranslatedKeys += 1;
        return;
      }
      if (item.translatedCount === 0) {
        untranslatedKeys += 1;
        return;
      }
      partiallyTranslatedKeys += 1;
    });

    return {
      totalKeys: items.length,
      fullyTranslatedKeys,
      partiallyTranslatedKeys,
      untranslatedKeys,
    };
  }
}
