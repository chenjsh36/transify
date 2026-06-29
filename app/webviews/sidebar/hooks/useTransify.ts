import React, { useState, useEffect } from 'react';
import { ReqGetTransifyMessage, ReqInitTransify, ReqUpdateTranslatorConfigMessage } from '../../../../src/types/messageFromWebview';
import { WebviewTransifyMap, WebviewTranslatorConfigMap } from '../types/transify';
import { postMessage } from '../api';
import { DEFAULT_LANGUAGE_CODE, LanguageCode } from '../../../../src/constants/language';

export interface UseTransifyRes {
  initError: string;
  keyPrefix: string;
  transifyMap: WebviewTransifyMap;
  currentTranslatorConfigPath: string;
  translatorConfigMap: WebviewTranslatorConfigMap;
  updateTransifyMap: (value: WebviewTransifyMap) => void;
  getTransifyLoading: boolean;
  getTransify: (params: { resources: string[]; collections: string[] }) => void;
  updateTranslatorConfig: (currentTranslatorConfigPath: string) => void;
  initTransify: (language?: LanguageCode, forceRefresh?: boolean) => void;
}

export default function useTransify(): UseTransifyRes {
  const [initError, setInitError ] = useState<string>('');
  const [keyPrefix, setKeyPrefix] = useState<string>('');
  const [currentTranslatorConfigPath, setCurrentTranslatorConfigPath] = useState<string>('');
  const [translatorConfigMap, setTranslatorConfigMap] = useState<WebviewTranslatorConfigMap>({});

  const [transifyMap, setTransifyMap] = useState<WebviewTransifyMap>({ resource: {}, collection: {} });
  const [getTransifyLoading, setGetTransifyLoading] = useState<boolean>(false);

  const updateTransifyMap = (value: WebviewTransifyMap) => {
    setTransifyMap(value);
  };

  const initTransify = async (
    language: LanguageCode = DEFAULT_LANGUAGE_CODE,
    forceRefresh = false
  ) => {
    setGetTransifyLoading(true);
    const res = await postMessage<ReqInitTransify>({
      type: 'MSG_REQ_INIT_TRANSIFY',
      payload: {
        language,
        forceRefresh,
      }
    });
    setGetTransifyLoading(false);
    if (res.success) {
      setTransifyMap(res?.transifyMap || { resource: {}, collection: {} });
      setKeyPrefix(res?.keyPrefix || '');
      setCurrentTranslatorConfigPath(res?.currentTranslatorConfigPath);
      setTranslatorConfigMap(res?.translatorConfigMap);
      setInitError('');
    } else {
      setInitError(res?.errorMessage);
    }
  };

  const getTransify = async (params: { resources: string[]; collections: string[] }) => {
    setGetTransifyLoading(true);
    const res = await postMessage<ReqGetTransifyMessage>({
      type: 'MSG_REQ_GET_TRANSIFY',
      payload: params,
    });
    setGetTransifyLoading(false);
    if (res.success) {
      setTransifyMap(res?.transifyMap || { resource: {}, collection: {} });
    }
  };

  const updateTranslatorConfig = async (currentTranslatorConfigPath: string) => {
    const res = await postMessage<ReqUpdateTranslatorConfigMessage>({
      type: 'MSG_REQ_UPDATE_TRANSLATOR_CONFIG',
      payload: {
        currentTranslatorConfigPath,
      },
    });
    if (res.success) {
      setCurrentTranslatorConfigPath(res?.currentTranslatorConfigPath);
      setTransifyMap(res?.transifyMap);
    }
  };

  useEffect(() => {
    initTransify();
  }, []);

  return {
    initError,
    keyPrefix,
    transifyMap,
    currentTranslatorConfigPath,
    translatorConfigMap,
    updateTransifyMap,
    getTransifyLoading,
    getTransify,
    updateTranslatorConfig,
    initTransify,
  };
}
