import { TransifyMap, TranslatorConfigMap } from '../transify/transifyProvider';
export type MessageType =
  | 'MSG_SHOW_TRANSIFY_VIEW'
  | 'MSG_GET_TRANSIFY_DONE'
  | 'MSG_ADD_TRANSIFY_DONE'
  | 'MSG_GET_JIRA_ID_DONE'
  | 'MSG_GET_SETTING_CONFIG_DONE'
  | 'MSG_UPDATE_TRANSLATOR_CONFIG_DONE'
  | 'MSG_CHECK_GOOGLE_CREDENTIALS_DONE'
  | 'MSG_CONFIGURE_GOOGLE_CREDENTIALS_DONE';

export interface Message {
  type: MessageType;
  payload?: any;
  reqId?: string;
}
export interface ShowTransifyViewMessage extends Message {
  type: 'MSG_SHOW_TRANSIFY_VIEW';
  payload: {
    type?: 'add' | 'search';
    selectedText?: string;
  };
}

export interface GetTransifyDoneMessage extends Message {
  type: 'MSG_GET_TRANSIFY_DONE';
  payload: {
    success: boolean;
    errorMessage?: string;
    transifyMap?: TransifyMap;
    keyPrefix?: string;
    currentTranslatorConfigPath?: string;
    translatorConfigMap?: TranslatorConfigMap
  };
}

export interface AddTransifyDoneMessage extends Message {
  type: 'MSG_ADD_TRANSIFY_DONE';
  payload: {
    success: boolean;
    errorMessage?: string;
  };
}

export interface GetJiraIdDoneMessage extends Message {
  type: 'MSG_GET_JIRA_ID_DONE';
  payload: {
    success: boolean;
    errorMessage?: string
    jiraId: string;
    branchName: string;
  }
}

export interface GetSettingConfigDoneMessage extends Message {
  type: 'MSG_GET_SETTING_CONFIG_DONE';
  payload: {
    success: boolean;
    errorMessage?: string
    token?: string;
    keyPrefix?: string;
    spreadsheetId?: string;
    resourceProjectMap?: Record<string, string>;
    enableLocalCache?: boolean;
    cacheTtlHours?: number;
    translationStatusDefaultLanguageCodes?: string[];
  }
}

export interface UpdateTranslatorConfigDoneMessage extends Message {
  type: 'MSG_UPDATE_TRANSLATOR_CONFIG_DONE';
  payload: {
    success: boolean;
    errorMessage?: string
    transifyMap?: TransifyMap;
    keyPrefix?: string;
    currentTranslatorConfigPath?: string;
  }
}

export interface CheckGoogleCredentialsDoneMessage extends Message {
  type: 'MSG_CHECK_GOOGLE_CREDENTIALS_DONE';
  payload: {
    success: boolean;
    errorMessage?: string;
    configured: boolean;
  }
}

export interface ConfigureGoogleCredentialsDoneMessage extends Message {
  type: 'MSG_CONFIGURE_GOOGLE_CREDENTIALS_DONE';
  payload: {
    success: boolean;
    errorMessage?: string;
  }
}
