import * as vscode from 'vscode';
import { PluralObject } from './tsp';
/* eslint-disable @typescript-eslint/naming-convention */
const axios = require('axios').default;
const FormData = require('form-data');

export const baseUrl = 'https://transify.seagroup.com';

// TODO delete lately
export const defaultResource = '3970';
export const defaultToken = 'Token 1fd0ed05d0034f8006025c2ed0dcf2083d8a271d';

export const getTokenFromSetting = (): string => {
  const config = vscode.workspace.getConfiguration('transify').get('token') as string;
  return config;
};

export interface AxionsResponse<T> {
  data?: T;
  status?: number;
  statusText?: string;
}

export interface ReqGetTransifyKeysParams {
  resource?: string;
  token?: string;
}

export type TransifyKeyMap = { [transifyKey: string]: string };

export type ReqGetTransifyKeysResponse = TransifyKeyMap;

export function reqGetTransifyKeys(
  params: ReqGetTransifyKeysParams
): Promise<AxionsResponse<ReqGetTransifyKeysResponse>> {
  console.log('reqGetTransifyKeys', params);
  const token = getTokenFromSetting();
  const { resource = defaultResource } = params;
  return axios({
    method: 'get',
    url: `${baseUrl}/api/resources/${resource}/languagestoken/export/json`,
    headers: {
      Authorization: token,
    },
  });
}

export interface ReqAddTransifyKeysParams {
  resource?: string;
  token?: string;
  transifyKeyMap?: { [key: string]: string };
}

export function reqAddTransifyKeys(params: ReqAddTransifyKeysParams) {
  const token = getTokenFromSetting();
  const { resource = defaultResource, transifyKeyMap = {} } = params;
  const transifyKeyMapStr = JSON.stringify(transifyKeyMap);
  const formData = new FormData();

  formData.append('file', transifyKeyMapStr, {
    filename: 'transifyKeyMapStr.json',
    contentType: 'text/plain',
  });
  return axios({
    method: 'post',
    url: `${baseUrl}/api/resources/${resource}/languagestoken/import/json`,
    headers: {
      Authorization: token,
    },
    data: formData,
  });
}
