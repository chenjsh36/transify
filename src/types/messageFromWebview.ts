import { TransifyKeyMap } from '../apis/transify';

export type MessageType =
  | 'MSG_REQ_INIT_TRANSIFY'
  | 'MSG_REQ_ADD_TRANSIFY'
  | 'MSG_REQ_GET_TRANSIFY'
  | 'MSG_REQ_RELOAD'
  | 'MSG_REQ_GET_JIRA_ID'
  | 'MSG_REQ_GET_SETTING_CONFIG'
  | 'MSG_REQ_UPDATE_TRANSLATOR_CONFIG'
  | 'MSG_REQ_OPEN_SETTINGS'
  | 'MSG_REQ_CHECK_GOOGLE_CREDENTIALS'
  | 'MSG_REQ_CONFIGURE_GOOGLE_CREDENTIALS';

export interface Message {
  type: MessageType;
  payload?: any;
  reqId?: string;
}

export interface ReqInitTransify extends Message {
  type: 'MSG_REQ_INIT_TRANSIFY';
  payload: {
    language: string;
  }
}

export interface ReqAddTransifyMessage extends Message {
  type: 'MSG_REQ_ADD_TRANSIFY';
  payload: {
    resource: string;
    transifyKeyMap: TransifyKeyMap; // 支持添加复数 keys
    sync2GoogleSheet: boolean;
    sheetTitle?: string;
    isUpdate?: boolean;
  };
}

export interface ReqGetTransifyMessage extends Message {
  type: 'MSG_REQ_GET_TRANSIFY';
  payload: {
    resources?: string[];
    collections?: string[];
    utmCollections?: string[];
  };
}

export interface ReqReloadMessage extends Message {
  type: 'MSG_REQ_RELOAD';
}

export interface ReqGetJiraIdMessage extends Message {
  type: 'MSG_REQ_GET_JIRA_ID',
}

export interface ReqGetSettingConfigMessage extends Message {
  type: 'MSG_REQ_GET_SETTING_CONFIG';
}

export interface ReqUpdateTranslatorConfigMessage extends Message {
  type: 'MSG_REQ_UPDATE_TRANSLATOR_CONFIG';
  payload: {
    currentTranslatorConfigPath: string;
  }
}

export interface ReqOpenSettingsMessage extends Message {
  type: 'MSG_REQ_OPEN_SETTINGS';
}

export interface ReqCheckGoogleCredentialsMessage extends Message {
  type: 'MSG_REQ_CHECK_GOOGLE_CREDENTIALS';
}

export interface ReqConfigureGoogleCredentialsMessage extends Message {
  type: 'MSG_REQ_CONFIGURE_GOOGLE_CREDENTIALS';
}