import React, { useState, useEffect } from 'react';
import { ReqGetTransifyMessage, ReqInitTransify } from '../../src/types/messageFromWebview';
import { TransifyMap } from '../../src/transify/transifyProvider';
import { postMessage } from '../api';

export interface UseTransifyRes {
  initError: string;
  keyPrefix: string;
  transifyMap: TransifyMap;
  updateTransifyMap: (value: TransifyMap) => void;
  getTransifyLoading: boolean;
  getTransify: (params: { resources: string[]; collections: string[] }) => void;
}

export default function useTransify(): UseTransifyRes {
  const [initError, setInitError ] = useState<string>('');
  const [keyPrefix, setKeyPrefix] = useState<string>('');
  const [transifyMap, setTransifyMap] = useState<TransifyMap>({ resource: {}, collection: {} });
  const [getTransifyLoading, setGetTransifyLoading] = useState<boolean>(false);

  const updateTransifyMap = (value: TransifyMap) => {
    setTransifyMap(value);
  };

  const initTransify = async () => {
    setGetTransifyLoading(true);
    const res = await postMessage<ReqInitTransify>({
      type: 'MSG_REQ_INIT_TRANSIFY',
    });
    setGetTransifyLoading(false);
    if (res.success) {
      setTransifyMap(res?.transifyMap || { resource: {}, collection: {} });
      setKeyPrefix(res?.keyPrefix || '');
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

  useEffect(() => {
    initTransify();
  }, []);

  return {
    initError,
    keyPrefix,
    transifyMap,
    updateTransifyMap,
    getTransifyLoading,
    getTransify,
  };
}
