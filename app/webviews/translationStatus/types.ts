import { LanguageCode } from '../../../src/constants/language';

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

export type TranslationStatusIncomingMessage =
  | { type: 'loading'; forceRefresh?: boolean; message: string }
  | { type: 'data'; payload: TranslationStatusPayload }
  | { type: 'error'; message: string }
  | { type: 'defaultLanguagesSaved'; languageCodes: LanguageCode[] };

export type TranslationStatusOutgoingMessage =
  | { type: 'ready' }
  | { type: 'refresh'; forceRefresh: boolean; sheetTitle?: string; languageCodes?: LanguageCode[] }
  | { type: 'saveDefaultLanguages'; languageCodes: LanguageCode[] }
  | { type: 'openDefaultLanguagesSetting' };
