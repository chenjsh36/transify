import { window } from 'vscode';
import { GoogleSheetProvider, TransifySheetEntry } from '../drive/model/googleSheetProvider';
import {
  LanguageCode,
  SORTED_TRANSIFY_LANGUAGES,
  getLanguageByCode,
  getLanguageLabelByCode,
} from '../constants/language';
import { DriveExtensionSettings } from '../driveExtensionSettings';
import { getJiraIdFromCurrentBranch } from '../utils/command';
import { TransifyProvider } from './transifyProvider';

const LANGUAGE_FETCH_CONCURRENCY = 4;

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
  suggestedSheetTitle: string;
  jiraId: string;
  branchName: string;
  languages: Array<{ code: LanguageCode; label: string }>;
  selectedLanguageCodes: LanguageCode[];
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
    sheetTitleOverride,
    languageCodes,
  }: {
    forceRefresh?: boolean;
    sheetTitleOverride?: string;
    languageCodes?: string[];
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
    const suggestedSheetTitle = jiraId;
    const sheetTitle = sheetTitleOverride?.trim() || suggestedSheetTitle;

    if (!sheetTitle) {
      throw new Error('Cannot determine sheet title. Please select a project or enter a sheet title manually.');
    }

    const entries = await this.googleSheetProvider.getTransifySheetEntries({
      spreadsheetId,
      sheetTitle,
    });

    const resourceIds = Array.from(new Set(entries.map(item => item.resourceId).filter(Boolean)));
    const selectedLanguageCodes = this.resolveSelectedLanguageCodes(languageCodes);
    const resolvedLanguageCodes = this.resolveEffectiveLanguageCodes(selectedLanguageCodes);
    const languages = SORTED_TRANSIFY_LANGUAGES.map(language => ({
      code: language.code,
      label: language.label,
    }));

    const {
      translationsByLanguage,
      warnings,
    } = await this.loadTranslationsByLanguages({
      resourceIds,
      languageCodes: resolvedLanguageCodes,
      forceRefresh,
    });

    if (warnings.length) {
      window.showWarningMessage(warnings.join(' | '));
    }

    const items = entries.map(entry =>
      this.buildStatusItem(entry, translationsByLanguage, resolvedLanguageCodes)
    );
    const summary = this.buildSummary(items);

    return {
      spreadsheetId,
      sheetTitle,
      suggestedSheetTitle,
      jiraId,
      branchName,
      languages,
      selectedLanguageCodes,
      items,
      summary,
    };
  }

  private resolveSelectedLanguageCodes(languageCodes?: string[]): LanguageCode[] {
    const sourceCodes =
      typeof languageCodes === 'undefined'
        ? this.settings.getTranslationStatusDefaultLanguageCodes()
        : languageCodes;

    return Array.from(
      new Set(
        (sourceCodes ?? [])
          .map(code => `${code}`.trim())
          .filter((code): code is LanguageCode => !!code && !!getLanguageByCode(code))
      )
    );
  }

  private resolveEffectiveLanguageCodes(selectedLanguageCodes: LanguageCode[]): LanguageCode[] {
    if (selectedLanguageCodes.length) {
      return selectedLanguageCodes;
    }

    return SORTED_TRANSIFY_LANGUAGES.map(language => language.code);
  }

  private async loadTranslationsByLanguages({
    resourceIds,
    languageCodes,
    forceRefresh,
  }: {
    resourceIds: string[];
    languageCodes: LanguageCode[];
    forceRefresh: boolean;
  }): Promise<{
    translationsByLanguage: Record<string, Record<string, Record<string, string>>>;
    warnings: string[];
  }> {
    const translationsByLanguage: Record<string, Record<string, Record<string, string>>> = {};
    const warnings: string[] = [];

    for (let start = 0; start < languageCodes.length; start += LANGUAGE_FETCH_CONCURRENCY) {
      const currentChunk = languageCodes.slice(start, start + LANGUAGE_FETCH_CONCURRENCY);
      const chunkResults = await Promise.all(
        currentChunk.map(async languageCode => {
          try {
            const result = await this.transifyProvider.getResourceTranslationsByLanguage({
              resourceIds,
              language: languageCode,
              forceRefresh,
            });
            return {
              status: 'fulfilled' as const,
              languageCode,
              result,
            };
          } catch (error: any) {
            return {
              status: 'rejected' as const,
              languageCode,
              error,
            };
          }
        })
      );

      chunkResults.forEach(chunkResult => {
        const { languageCode } = chunkResult;
        if (chunkResult.status === 'rejected') {
          translationsByLanguage[languageCode] = {};
          warnings.push(`${languageCode}: ${chunkResult.error?.message || String(chunkResult.error)}`);
          return;
        }

        const { result } = chunkResult;
        translationsByLanguage[languageCode] = result.parsedResources;
        if (!result.success && result.errorMessage) {
          warnings.push(`${languageCode}: ${result.errorMessage}`);
        }
      });
    }

    return {
      translationsByLanguage,
      warnings,
    };
  }

  private buildStatusItem(
    entry: TransifySheetEntry,
    translationsByLanguage: Record<string, Record<string, Record<string, string>>>,
    languageCodes: LanguageCode[]
  ): TranslationStatusItem {
    const statuses: TranslationLanguageStatus[] = languageCodes.map(languageCode => {
      const resourceTranslations = translationsByLanguage[languageCode]?.[entry.resourceId] ?? {};
      const value = resourceTranslations?.[entry.key] ?? '';
      return {
        code: languageCode,
        label: getLanguageLabelByCode(languageCode),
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
