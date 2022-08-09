import { TransifyMap } from '../views/sidebar/ReactViewLoader';
export type MessageType =
  | 'MSG_SHOW_TRANSIFY_VIEW'
  | 'MSG_GET_TRANSIFY_DONE'
  | 'MSG_ADD_TRANSIFY_DONE';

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
  };
}

export interface AddTransifyDoneMessage extends Message {
  type: 'MSG_ADD_TRANSIFY_DONE';
  payload: {
    success: boolean;
    errorMessage?: string;
  };
}
